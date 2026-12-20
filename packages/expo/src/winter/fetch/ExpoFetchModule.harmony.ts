import { SharedObject, requireNativeModule } from 'expo-modules-core';

import type {
  NativeHeadersType,
  NativeRequestInit,
  NativeResponseEvents,
} from './NativeRequest';

interface FetchStartResult {
  status: number;
  statusText: string;
  url: string;
  redirected: boolean;
  rawHeaders: NativeHeadersType;
}

interface FetchChunkEvent {
  id: number;
  data: string;
}

interface FetchCompleteEvent {
  id: number;
  status: number;
  statusText: string;
  url: string;
  redirected: boolean;
  rawHeaders: NativeHeadersType;
}

interface FetchErrorEvent {
  id: number;
  error: string;
}

interface NativeHarmonyFetchModule {
  start(
    id: number,
    url: string,
    method: string,
    headers: NativeHeadersType,
    bodyBase64: string | null,
    redirect: string
  ): Promise<FetchStartResult>;
  cancel(id: number): void;
  addListener(event: string, listener: (payload: unknown) => void): { remove(): void };
}

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BASE64_LOOKUP = new Int16Array(128).fill(-1);
for (let i = 0; i < BASE64_CHARS.length; i++) {
  BASE64_LOOKUP[BASE64_CHARS.charCodeAt(i)] = i;
}

function bytesToBase64(bytes: Uint8Array): string {
  const len = bytes.byteLength;
  const parts: string[] = [];
  for (let i = 0; i < len; i += 3) {
    const a = bytes[i] ?? 0;
    const b = i + 1 < len ? (bytes[i + 1] ?? 0) : 0;
    const c = i + 2 < len ? (bytes[i + 2] ?? 0) : 0;
    const triplet = (a << 16) | (b << 8) | c;
    parts.push(
      BASE64_CHARS[(triplet >> 18) & 63]! +
        BASE64_CHARS[(triplet >> 12) & 63]! +
        (i + 1 < len ? BASE64_CHARS[(triplet >> 6) & 63]! : '=') +
        (i + 2 < len ? BASE64_CHARS[triplet & 63]! : '=')
    );
  }
  return parts.join('');
}

function base64ToBytes(input: string): Uint8Array<ArrayBuffer> {
  const clean = input.replace(/[\r\n\s]/g, '');
  if (clean.length === 0) {
    return new Uint8Array(new ArrayBuffer(0));
  }
  let padding = 0;
  if (clean.endsWith('==')) {
    padding = 2;
  } else if (clean.endsWith('=')) {
    padding = 1;
  }
  const outputLength = Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  const buffer = new ArrayBuffer(outputLength);
  const output = new Uint8Array(buffer);
  let outIndex = 0;

  for (let i = 0; i < clean.length; i += 4) {
    const c0 = clean.charCodeAt(i);
    const c1 = clean.charCodeAt(i + 1);
    const c2 = clean.charCodeAt(i + 2);
    const c3 = clean.charCodeAt(i + 3);
    const v0 = c0 < 128 ? (BASE64_LOOKUP[c0] ?? -1) : -1;
    const v1 = c1 < 128 ? (BASE64_LOOKUP[c1] ?? -1) : -1;
    const v2 = c2 === 61 ? 0 : c2 < 128 ? (BASE64_LOOKUP[c2] ?? -1) : -1;
    const v3 = c3 === 61 ? 0 : c3 < 128 ? (BASE64_LOOKUP[c3] ?? -1) : -1;
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) {
      throw new Error('Invalid base64 chunk received from native fetch module');
    }
    const triplet = (v0 << 18) | (v1 << 12) | (v2 << 6) | v3;
    if (outIndex < outputLength) {
      output[outIndex++] = (triplet >> 16) & 255;
    }
    if (outIndex < outputLength) {
      output[outIndex++] = (triplet >> 8) & 255;
    }
    if (outIndex < outputLength) {
      output[outIndex++] = triplet & 255;
    }
  }
  return output;
}

function mergeChunks(chunks: Uint8Array<ArrayBuffer>[]): Uint8Array<ArrayBuffer> {
  let total = 0;
  for (const chunk of chunks) {
    total += chunk.byteLength;
  }
  const merged = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

let nextRequestId = 1;
let listenersInstalled = false;
let cachedNativeModule: NativeHarmonyFetchModule | null = null;
const activeResponses = new Map<number, HarmonyNativeResponse>();

function getNativeModule(): NativeHarmonyFetchModule {
  if (cachedNativeModule == null) {
    cachedNativeModule = requireNativeModule<NativeHarmonyFetchModule>('ExpoFetchModule');
  }
  return cachedNativeModule;
}

function ensureNativeListeners(): NativeHarmonyFetchModule {
  const native = getNativeModule();
  if (!listenersInstalled) {
    listenersInstalled = true;
    native.addListener('didReceiveResponseData', (payload: unknown) => {
      const event = payload as FetchChunkEvent;
      if (!event || typeof event.id !== 'number' || typeof event.data !== 'string') {
        return;
      }
      const target = activeResponses.get(event.id);
      if (!target) {
        return;
      }
      try {
        target._handleChunk(base64ToBytes(event.data));
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        activeResponses.delete(event.id);
        target._handleError(message);
      }
    });
    native.addListener('didComplete', (payload: unknown) => {
      const event = payload as FetchCompleteEvent;
      if (!event || typeof event.id !== 'number') {
        return;
      }
      const target = activeResponses.get(event.id);
      if (!target) {
        return;
      }
      activeResponses.delete(event.id);
      target._handleComplete(event);
    });
    native.addListener('didFailWithError', (payload: unknown) => {
      const event = payload as FetchErrorEvent;
      if (!event || typeof event.id !== 'number') {
        return;
      }
      const target = activeResponses.get(event.id);
      if (!target) {
        return;
      }
      activeResponses.delete(event.id);
      target._handleError(typeof event.error === 'string' ? event.error : 'Network request failed');
    });
  }
  return native;
}

class HarmonyNativeResponse extends SharedObject<NativeResponseEvents> {
  private _requestId: number | null = null;
  private _headers: NativeHeadersType = [];
  private _status = 0;
  private _statusText = '';
  private _url = '';
  private _redirected = false;
  private _bodyUsed = false;
  private _streaming = false;
  private _completed = false;
  private _canceled = false;
  private _finalized = false;
  private _errorMessage: string | null = null;
  private _pendingChunks: Uint8Array<ArrayBuffer>[] = [];
  private _bufferPromise: Promise<ArrayBuffer> | null = null;
  private _resolveBuffer: ((buffer: ArrayBuffer) => void) | null = null;
  private _rejectBuffer: ((error: Error) => void) | null = null;

  get bodyUsed(): boolean {
    return this._bodyUsed;
  }

  get _rawHeaders(): NativeHeadersType {
    return this._headers;
  }

  get status(): number {
    return this._status;
  }

  get statusText(): string {
    return this._statusText;
  }

  get url(): string {
    return this._url;
  }

  get redirected(): boolean {
    return this._redirected;
  }

  _bindRequest(id: number, url: string): void {
    this._requestId = id;
    this._url = url;
  }

  _setMetadata(result: FetchStartResult): void {
    if (this._completed) {
      return;
    }
    this._status = result.status;
    this._statusText = result.statusText;
    this._url = result.url;
    this._redirected = result.redirected;
    this._headers = Array.isArray(result.rawHeaders) ? result.rawHeaders : [];
  }

  _handleChunk(chunk: Uint8Array<ArrayBuffer>): void {
    if (this._completed || this._canceled) {
      return;
    }
    if (this._streaming) {
      this.emit('didReceiveResponseData', chunk);
    } else {
      this._pendingChunks.push(chunk);
    }
  }

  _handleComplete(event: FetchCompleteEvent): void {
    if (this._completed || this._canceled) {
      return;
    }
    this._completed = true;
    if (event.status > 0) {
      this._status = event.status;
    }
    if (event.statusText) {
      this._statusText = event.statusText;
    }
    if (event.url) {
      this._url = event.url;
    }
    this._redirected = Boolean(event.redirected);
    if (Array.isArray(event.rawHeaders) && event.rawHeaders.length > 0) {
      this._headers = event.rawHeaders;
    }
    if (this._resolveBuffer) {
      const merged = mergeChunks(this._pendingChunks);
      this._pendingChunks = [];
      const resolve = this._resolveBuffer;
      this._resolveBuffer = null;
      this._rejectBuffer = null;
      resolve(merged.buffer);
      this._scheduleFinalization();
      return;
    }
    if (this._streaming) {
      this.emit('didComplete');
      this._scheduleFinalization();
    }
  }

  _handleError(message: string): void {
    if (this._completed || this._canceled) {
      return;
    }
    this._completed = true;
    this._errorMessage = message;
    this._pendingChunks = [];
    if (this._rejectBuffer) {
      const reject = this._rejectBuffer;
      this._resolveBuffer = null;
      this._rejectBuffer = null;
      reject(new Error(message));
      this._scheduleFinalization();
      return;
    }
    if (this._streaming) {
      this.emit('didFailWithError', message);
      this._scheduleFinalization();
    }
  }

  _abortPending(reason: string): void {
    if (this._canceled) {
      return;
    }
    this._canceled = true;
    this._pendingChunks = [];
    if (this._rejectBuffer) {
      const reject = this._rejectBuffer;
      this._resolveBuffer = null;
      this._rejectBuffer = null;
      reject(new Error(reason));
    }
    this._scheduleFinalization();
  }

  _markFinished(): void {
    this._completed = true;
    this._pendingChunks = [];
    this._scheduleFinalization();
  }

  async startStreaming(): Promise<Uint8Array<ArrayBuffer> | null> {
    if (this._canceled) {
      return null;
    }
    this._bodyUsed = true;
    if (this._completed) {
      if (this._errorMessage !== null) {
        const errorMessage = this._errorMessage;
        queueMicrotask(() => {
          this.emit('didFailWithError', errorMessage);
          this._scheduleFinalization();
        });
        return null;
      }
      if (this._pendingChunks.length === 0) {
        queueMicrotask(() => {
          this.emit('didComplete');
          this._scheduleFinalization();
        });
        return null;
      }
      const merged = mergeChunks(this._pendingChunks);
      this._pendingChunks = [];
      this._scheduleFinalization();
      return merged;
    }

    this._streaming = true;
    if (this._pendingChunks.length > 0) {
      const buffered = this._pendingChunks;
      this._pendingChunks = [];
      for (const chunk of buffered) {
        this.emit('didReceiveResponseData', chunk);
      }
    }
    return null;
  }

  cancelStreaming(reason: string): void {
    if (this._canceled) {
      return;
    }
    this._canceled = true;
    this._pendingChunks = [];
    if (this._rejectBuffer) {
      const reject = this._rejectBuffer;
      this._resolveBuffer = null;
      this._rejectBuffer = null;
      reject(new Error(reason || 'Stream canceled'));
    }
    const id = this._requestId;
    if (id != null && !this._completed) {
      activeResponses.delete(id);
      try {
        getNativeModule().cancel(id);
      } catch {
        // Ignore teardown failures after cancellation.
      }
    }
    this._scheduleFinalization();
  }

  private _readArrayBuffer(): Promise<ArrayBuffer> {
    this._bodyUsed = true;
    if (this._bufferPromise) {
      return this._bufferPromise;
    }
    if (this._canceled) {
      return Promise.reject(new Error('The operation was aborted.'));
    }
    if (this._completed) {
      if (this._errorMessage !== null) {
        this._scheduleFinalization();
        return Promise.reject(new Error(this._errorMessage));
      }
      const merged = mergeChunks(this._pendingChunks);
      this._pendingChunks = [];
      this._scheduleFinalization();
      return Promise.resolve(merged.buffer);
    }
    this._bufferPromise = new Promise<ArrayBuffer>((resolve, reject) => {
      this._resolveBuffer = resolve;
      this._rejectBuffer = reject;
    });
    return this._bufferPromise;
  }

  async arrayBuffer(): Promise<ArrayBuffer> {
    return this._readArrayBuffer();
  }

  async text(): Promise<string> {
    const buffer = await this._readArrayBuffer();
    return new TextDecoder().decode(buffer);
  }

  private _scheduleFinalization(): void {
    if (this._finalized) {
      return;
    }
    this._finalized = true;
    queueMicrotask(() => {
      this.emit('readyForJSFinalization');
    });
  }
}

class HarmonyNativeRequest extends SharedObject {
  private readonly _response: HarmonyNativeResponse;
  private _requestId: number | null = null;
  private _canceled = false;

  constructor(response: HarmonyNativeResponse) {
    super();
    this._response = response;
  }

  async start(
    url: string,
    requestInit: NativeRequestInit,
    requestBody: Uint8Array | null
  ): Promise<HarmonyNativeResponse> {
    if (this._canceled) {
      throw new Error('The operation was aborted.');
    }
    const native = ensureNativeListeners();
    const id = nextRequestId++;
    this._requestId = id;
    activeResponses.set(id, this._response);
    this._response._bindRequest(id, url);

    const headers: NativeHeadersType = requestInit.headers ?? [];
    const method = requestInit.method ?? 'GET';
    const redirect = requestInit.redirect ?? 'follow';
    const bodyBase64 =
      requestBody != null && requestBody.byteLength > 0 ? bytesToBase64(requestBody) : null;

    try {
      const result = await native.start(id, url, method, headers, bodyBase64, redirect);
      if (this._canceled) {
        activeResponses.delete(id);
        throw new Error('The operation was aborted.');
      }
      this._response._setMetadata(result);
      return this._response;
    } catch (error) {
      activeResponses.delete(id);
      this._response._markFinished();
      throw error;
    }
  }

  cancel(): void {
    if (this._canceled) {
      return;
    }
    this._canceled = true;
    const id = this._requestId;
    if (id == null) {
      this._response._abortPending('The operation was aborted.');
      return;
    }
    this._response._abortPending('The operation was aborted.');
    activeResponses.delete(id);
    try {
      getNativeModule().cancel(id);
    } catch {
      // Request may already be finished or native module unavailable.
    }
  }
}

export const ExpoFetchModule = {
  NativeRequest: HarmonyNativeRequest,
  NativeResponse: HarmonyNativeResponse,
};
