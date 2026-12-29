import { http } from '@kit.NetworkKit';
import { util } from '@kit.ArkTS';
import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Class,
  Constructor,
  EXPO_APP_METRICS_SKIP_HEADER,
  ExpoError,
  ExpoNetworkRedirect,
  ExpoNetworkRequestCompleted,
  ExpoNetworkRequestStarted,
  Function,
  hasNetworkRequestListeners,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  notifyNetworkRequestCompleted,
  notifyNetworkRequestStarted,
  OnDestroy,
  Property,
  requireBytes,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';

const STATUS_LINE_REGEX = new RegExp('^HTTP/\\d+(?:\\.\\d+)?\\s+(\\d{3})(?:\\s+(.*))?$');
const HTTP_SCHEME_REGEX = new RegExp('^https?://', 'i');
const SCHEME_PREFIX_REGEX = new RegExp('^(https?:)//([^/]+)', 'i');
const DATA_END_FALLBACK_MS = 250;
const ERROR_MAX_REDIRECTS = 2300047;

function defaultStatusText(code: number): string {
  switch (code) {
    case 100: return 'Continue';
    case 101: return 'Switching Protocols';
    case 200: return 'OK';
    case 201: return 'Created';
    case 202: return 'Accepted';
    case 203: return 'Non-Authoritative Information';
    case 204: return 'No Content';
    case 205: return 'Reset Content';
    case 206: return 'Partial Content';
    case 300: return 'Multiple Choices';
    case 301: return 'Moved Permanently';
    case 302: return 'Found';
    case 303: return 'See Other';
    case 304: return 'Not Modified';
    case 307: return 'Temporary Redirect';
    case 308: return 'Permanent Redirect';
    case 400: return 'Bad Request';
    case 401: return 'Unauthorized';
    case 403: return 'Forbidden';
    case 404: return 'Not Found';
    case 405: return 'Method Not Allowed';
    case 408: return 'Request Timeout';
    case 409: return 'Conflict';
    case 410: return 'Gone';
    case 413: return 'Content Too Large';
    case 415: return 'Unsupported Media Type';
    case 429: return 'Too Many Requests';
    case 500: return 'Internal Server Error';
    case 501: return ['Not', 'Implemented'].join(' ');
    case 502: return 'Bad Gateway';
    case 503: return 'Service Unavailable';
    case 504: return 'Gateway Timeout';
    default: return '';
  }
}

function isRedirectStatus(code: number): boolean {
  return code === 301 || code === 302 || code === 303 || code === 307 || code === 308;
}

function resolveRedirectUrl(baseUrl: string, location: string): string {
  if (HTTP_SCHEME_REGEX.test(location)) {
    return location;
  }
  const match = SCHEME_PREFIX_REGEX.exec(baseUrl);
  if (!match) {
    return location;
  }
  const scheme = match[1];
  const host = match[2];
  if (location.startsWith('//')) {
    return scheme + location;
  }
  if (location.startsWith('/')) {
    return scheme + '//' + host + location;
  }
  const queryIndex = baseUrl.indexOf('?');
  const cleanBase = queryIndex >= 0 ? baseUrl.substring(0, queryIndex) : baseUrl;
  const slashIndex = cleanBase.lastIndexOf('/');
  const prefix = slashIndex > scheme.length + 1
    ? cleanBase.substring(0, slashIndex + 1)
    : scheme + '//' + host + '/';
  return prefix + location;
}

function buildRequestHeaders(rawHeaders: Object | null | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (rawHeaders === null || rawHeaders === undefined || !Array.isArray(rawHeaders)) {
    return result;
  }
  const keyByLower: Map<string, string> = new Map();
  const entries = rawHeaders as Object[];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (!Array.isArray(entry)) {
      continue;
    }
    const pair = entry as Object[];
    if (pair.length < 2) {
      continue;
    }
    const name = String(pair[0]);
    const value = String(pair[1]);
    const lower = name.toLowerCase();
    const existingKey = keyByLower.get(lower);
    if (existingKey !== undefined) {
      result[existingKey] = result[existingKey] + ', ' + value;
    } else {
      keyByLower.set(lower, name);
      result[name] = value;
    }
  }
  return result;
}

function mapStandardMethod(method: string): http.RequestMethod | null {
  switch (method) {
    case 'GET': return http.RequestMethod.GET;
    case 'POST': return http.RequestMethod.POST;
    case 'PUT': return http.RequestMethod.PUT;
    case 'DELETE': return http.RequestMethod.DELETE;
    case 'HEAD': return http.RequestMethod.HEAD;
    case 'OPTIONS': return http.RequestMethod.OPTIONS;
    case 'TRACE': return http.RequestMethod.TRACE;
    case 'CONNECT': return http.RequestMethod.CONNECT;
    default: return null;
  }
}

function mergeChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (let i = 0; i < chunks.length; i++) {
    total += chunks[i].byteLength;
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

export class ExpoFetchResponse extends SharedObject {
  public status: number = 0;
  public statusText: string = '';
  public url: string = '';
  public redirected: boolean = false;
  public rawHeaders: string[][] = [];
  public bodyUsed: boolean = false;

  private streaming: boolean = false;
  private completed: boolean = false;
  private canceled: boolean = false;
  private finalized: boolean = false;
  private errorMessage: string | null = null;
  private pendingChunks: Uint8Array[] = [];
  private bufferPromise: Promise<ArrayBuffer> | null = null;
  private resolveBuffer: ((buf: ArrayBuffer) => void) | null = null;
  private rejectBuffer: ((err: Error) => void) | null = null;
  private cancelHandler: (() => void) | null = null;

  constructor() {
    super();
    this.__expo_module_name__ = 'ExpoFetchModule';
    this.__expo_class_name__ = 'NativeResponse';
  }

  public bindRequest(url: string, cancelFn: () => void): void {
    this.url = url;
    this.cancelHandler = cancelFn;
  }

  public setMetadata(
    status: number,
    statusText: string,
    url: string,
    redirected: boolean,
    rawHeaders: string[][]
  ): void {
    if (this.completed) {
      return;
    }
    this.status = status;
    this.statusText = statusText;
    this.url = url;
    this.redirected = redirected;
    this.rawHeaders = rawHeaders;
  }

  public handleChunk(chunk: ArrayBuffer): void {
    if (this.completed || this.canceled || chunk.byteLength === 0) {
      return;
    }
    const copy = new Uint8Array(chunk.byteLength);
    copy.set(new Uint8Array(chunk));
    if (this.streaming) {
      this.emit('didReceiveResponseData', copy);
    } else {
      this.pendingChunks.push(copy);
    }
  }

  public handleComplete(
    status: number,
    statusText: string,
    url: string,
    redirected: boolean,
    rawHeaders: string[][]
  ): void {
    if (this.completed || this.canceled) {
      return;
    }
    this.completed = true;
    if (status > 0) {
      this.status = status;
    }
    if (statusText.length > 0) {
      this.statusText = statusText;
    }
    if (url.length > 0) {
      this.url = url;
    }
    this.redirected = redirected;
    if (rawHeaders.length > 0) {
      this.rawHeaders = rawHeaders;
    }
    if (this.resolveBuffer !== null) {
      const merged = mergeChunks(this.pendingChunks);
      this.pendingChunks = [];
      const resolve = this.resolveBuffer;
      this.resolveBuffer = null;
      this.rejectBuffer = null;
      resolve(merged.buffer as ArrayBuffer);
      this.scheduleFinalization();
      return;
    }
    if (this.streaming) {
      this.emit('didComplete');
      this.scheduleFinalization();
    }
  }

  public handleError(message: string): void {
    if (this.completed || this.canceled) {
      return;
    }
    this.completed = true;
    this.errorMessage = message;
    this.pendingChunks = [];
    if (this.rejectBuffer !== null) {
      const reject = this.rejectBuffer;
      this.resolveBuffer = null;
      this.rejectBuffer = null;
      reject(new Error(message));
      this.scheduleFinalization();
      return;
    }
    if (this.streaming) {
      this.emit('didFailWithError', message);
      this.scheduleFinalization();
    }
  }

  public abortPending(reason: string): void {
    if (this.canceled) {
      return;
    }
    this.canceled = true;
    this.pendingChunks = [];
    if (this.rejectBuffer !== null) {
      const reject = this.rejectBuffer;
      this.resolveBuffer = null;
      this.rejectBuffer = null;
      reject(new Error(reason));
    }
    this.scheduleFinalization();
  }

  public markFinished(): void {
    this.completed = true;
    this.pendingChunks = [];
    this.scheduleFinalization();
  }

  public async startStreaming(): Promise<Uint8Array | null> {
    if (this.canceled) {
      return null;
    }
    this.bodyUsed = true;
    if (this.completed) {
      if (this.errorMessage !== null) {
        const errMsg = this.errorMessage;
        setTimeout(() => {
          this.emit('didFailWithError', errMsg);
          this.scheduleFinalization();
        }, 0);
        return null;
      }
      if (this.pendingChunks.length === 0) {
        setTimeout(() => {
          this.emit('didComplete');
          this.scheduleFinalization();
        }, 0);
        return null;
      }
      const merged = mergeChunks(this.pendingChunks);
      this.pendingChunks = [];
      this.scheduleFinalization();
      return merged;
    }

    this.streaming = true;
    if (this.pendingChunks.length > 0) {
      const buffered = this.pendingChunks;
      this.pendingChunks = [];
      for (let i = 0; i < buffered.length; i++) {
        this.emit('didReceiveResponseData', buffered[i]);
      }
    }
    return null;
  }

  public cancelStreaming(reason: string): void {
    if (this.canceled) {
      return;
    }
    this.canceled = true;
    this.pendingChunks = [];
    if (this.rejectBuffer !== null) {
      const reject = this.rejectBuffer;
      this.resolveBuffer = null;
      this.rejectBuffer = null;
      reject(new Error(reason.length > 0 ? reason : 'Stream canceled'));
    }
    const handler = this.cancelHandler;
    this.cancelHandler = null;
    if (handler !== null && !this.completed) {
      handler();
    }
    this.scheduleFinalization();
  }

  public arrayBuffer(): Promise<ArrayBuffer> {
    this.bodyUsed = true;
    if (this.bufferPromise !== null) {
      return this.bufferPromise;
    }
    if (this.canceled) {
      return Promise.reject(new Error('The operation was aborted.'));
    }
    if (this.completed) {
      if (this.errorMessage !== null) {
        this.scheduleFinalization();
        return Promise.reject(new Error(this.errorMessage));
      }
      const merged = mergeChunks(this.pendingChunks);
      this.pendingChunks = [];
      this.scheduleFinalization();
      return Promise.resolve(merged.buffer as ArrayBuffer);
    }
    this.bufferPromise = new Promise<ArrayBuffer>((resolve, reject) => {
      this.resolveBuffer = resolve;
      this.rejectBuffer = reject;
    });
    return this.bufferPromise;
  }

  public async text(): Promise<string> {
    const buffer = await this.arrayBuffer();
    if (buffer.byteLength === 0) {
      return '';
    }
    return util.TextDecoder.create('utf-8').decodeToString(new Uint8Array(buffer));
  }

  public scheduleFinalization(): void {
    if (this.finalized) {
      return;
    }
    this.finalized = true;
    this.cancelHandler = null;
    setTimeout(() => {
      this.emit('readyForJSFinalization');
    }, 0);
  }

  public override deallocate(): void {
    const handler = this.cancelHandler;
    this.cancelHandler = null;
    this.pendingChunks = [];
    if (handler !== null && !this.completed) {
      handler();
    }
  }
}

function estimateRequestHeaderBytes(method: string, url: string, headers: Record<string, string>): number {
  const schemeEnd = url.indexOf('://');
  const pathStart = schemeEnd >= 0 ? url.indexOf('/', schemeEnd + 3) : -1;
  let pathAndQuery = pathStart >= 0 ? url.substring(pathStart) : '/';
  const hashIndex = pathAndQuery.indexOf('#');
  if (hashIndex >= 0) {
    pathAndQuery = pathAndQuery.substring(0, hashIndex);
  }
  let total = method.length + 1 + pathAndQuery.length + 1 + 8 + 2 + 2;
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    total += key.length + 2 + headers[key].length + 2;
  }
  return total;
}

function estimateResponseHeaderBytes(statusLine: string, headers: string[][]): number {
  let total = statusLine.length + 2 + 2;
  for (let i = 0; i < headers.length; i++) {
    const pair = headers[i];
    total += pair[0].length + 2 + pair[1].length + 2;
  }
  return total;
}

function parseNetworkProtocol(statusLine: string): string | null {
  const trimmed = statusLine.trim().toUpperCase();
  if (trimmed.startsWith('HTTP/3')) {
    return 'h3';
  }
  if (trimmed.startsWith('HTTP/2')) {
    return 'h2';
  }
  if (trimmed.startsWith('HTTP/1.1')) {
    return 'http/1.1';
  }
  if (trimmed.startsWith('HTTP/1.0')) {
    return 'http/1.0';
  }
  return null;
}

export class ExpoFetchRequest extends SharedObject {
  private static nextObservationSeq: number = 0;
  private readonly response: ExpoFetchResponse;
  private readonly activeSet: Set<ExpoFetchRequest>;
  private client: http.HttpRequest | null = null;
  private method: string = 'GET';
  private redirect: string = 'follow';
  private currentUrl: string = '';
  private redirected: boolean = false;
  private statusCode: number = 0;
  private statusText: string = '';
  private rawHeaders: string[][] = [];
  private contentLength: number = -1;
  private bytesReceived: number = 0;
  private headersSettled: boolean = false;
  private dataEnded: boolean = false;
  private requestDone: boolean = false;
  private manualRedirectDone: boolean = false;
  private finished: boolean = false;
  private canceled: boolean = false;
  private silent: boolean = false;
  private observationId: string = '';
  private observedUrl: string = '';
  private observedMethod: string = '';
  private observedStartMs: number = 0;
  private observedRequestBytes: number = 0;
  private observedResponseHeaderBytes: number = 0;
  private observedProtocol: string | null = null;
  private observedRedirects: ExpoNetworkRedirect[] = [];
  private endTimer: number = -1;
  private resolveHeaders: ((res: ExpoFetchResponse) => void) | null = null;
  private rejectHeaders: ((err: Object) => void) | null = null;

  constructor(response: ExpoFetchResponse, activeSet: Set<ExpoFetchRequest>) {
    super();
    this.__expo_module_name__ = 'ExpoFetchModule';
    this.__expo_class_name__ = 'NativeRequest';
    this.response = response;
    this.activeSet = activeSet;
  }

  public start(
    url: string,
    requestInit: Object | null | undefined,
    requestBody: Object | null | undefined
  ): Promise<ExpoFetchResponse> {
    if (this.canceled) {
      return Promise.reject(new ExpoError('ERR_FETCH_ABORTED', 'The operation was aborted.'));
    }
    if (url.length === 0 || !HTTP_SCHEME_REGEX.test(url)) {
      return Promise.reject(new ExpoError('ERR_FETCH_URL', 'Only http and https URLs are supported'));
    }

    let rawMethod = 'GET';
    let redirect = 'follow';
    let rawHeaders: Object | null | undefined = undefined;
    if (requestInit !== null && requestInit !== undefined && typeof requestInit === 'object') {
      const initRec = requestInit as Record<string, Object>;
      if (typeof initRec['method'] === 'string') {
        rawMethod = initRec['method'] as string;
      }
      if (typeof initRec['redirect'] === 'string') {
        redirect = initRec['redirect'] as string;
      }
      rawHeaders = initRec['headers'];
    }
    const method = rawMethod.toUpperCase();
    if (redirect !== 'follow' && redirect !== 'error' && redirect !== 'manual') {
      return Promise.reject(new ExpoError('ERR_FETCH_REDIRECT', 'Invalid redirect mode: ' + redirect));
    }

    const builtHeaders = buildRequestHeaders(rawHeaders);
    const skipHeaderLower = EXPO_APP_METRICS_SKIP_HEADER.toLowerCase();
    let shouldSkipObservation = false;
    const filteredHeaders: Record<string, string> = {};
    const headerKeys = Object.keys(builtHeaders);
    for (let i = 0; i < headerKeys.length; i++) {
      const key = headerKeys[i];
      if (key.toLowerCase() === skipHeaderLower) {
        shouldSkipObservation = true;
      } else {
        filteredHeaders[key] = builtHeaders[key];
      }
    }
    const finalHeaders = shouldSkipObservation ? filteredHeaders : builtHeaders;

    const options: http.HttpRequestOptions = {
      header: finalHeaders,
      usingCache: false,
      connectTimeout: 60000,
      readTimeout: 0,
    };

    const standardMethod = mapStandardMethod(method);
    if (standardMethod !== null) {
      options.method = standardMethod;
    } else if (deviceInfo.sdkApiVersion >= 23) {
      options.method = http.RequestMethod.POST;
      options.customMethod = method;
    } else {
      return Promise.reject(
        new ExpoError('ERR_FETCH_METHOD', 'HTTP method ' + method + ' requires HarmonyOS API 23 or higher')
      );
    }

    if ((redirect === 'error' || redirect === 'manual') && deviceInfo.sdkApiVersion >= 23) {
      options.maxRedirects = 0;
    }

    let requestBodyBytes = 0;
    if (requestBody !== null && requestBody !== undefined && method !== 'GET' && method !== 'HEAD') {
      const bodyBytes = requireBytes([requestBody], 0, 'requestBody');
      if (bodyBytes.byteLength > 0) {
        requestBodyBytes = bodyBytes.byteLength;
        const bodyCopy = new Uint8Array(bodyBytes.byteLength);
        bodyCopy.set(bodyBytes);
        options.extraData = bodyCopy.buffer as ArrayBuffer;
      }
    }

    this.method = method;
    this.redirect = redirect;
    this.currentUrl = url;
    this.observationId = '';
    this.observedRedirects = [];
    this.observedProtocol = null;
    this.observedResponseHeaderBytes = 0;
    if (!shouldSkipObservation && hasNetworkRequestListeners()) {
      ExpoFetchRequest.nextObservationSeq += 1;
      this.observationId = 'fetch-' + String(ExpoFetchRequest.nextObservationSeq);
      this.observedUrl = url;
      this.observedMethod = method;
      this.observedStartMs = Date.now();
      this.observedRequestBytes = estimateRequestHeaderBytes(method, url, finalHeaders) + requestBodyBytes;
      notifyNetworkRequestStarted(
        new ExpoNetworkRequestStarted(
          this.observationId,
          this.observedUrl,
          this.observedMethod,
          this.observedStartMs
        )
      );
    }
    this.response.bindRequest(url, () => {
      this.cancel();
    });

    return new Promise<ExpoFetchResponse>((resolve, reject) => {
      this.resolveHeaders = resolve;
      this.rejectHeaders = reject;
      const client = http.createHttp();
      this.client = client;
      this.activeSet.add(this);

      try {
        client.on('headersReceive', (header: Object) => {
          this.handleHeaders(header);
        });
        client.on('dataReceive', (chunk: ArrayBuffer) => {
          this.handleDataChunk(chunk);
        });
        client.on('dataEnd', () => {
          this.handleDataEnd();
        });
        client.requestInStream(url, options).then((code: number) => {
          this.handleRequestResolved(code);
        }).catch((error: Object) => {
          this.handleRequestRejected(error);
        });
      } catch (error) {
        const err = error as BusinessError;
        const message = err.message ? err.message : 'Failed to start HTTP request';
        this.abortRequest(message);
      }
    });
  }

  public cancel(): void {
    if (this.canceled) {
      return;
    }
    this.canceled = true;
    this.silent = true;
    this.response.abortPending('The operation was aborted.');
    if (this.client !== null) {
      this.abortRequest('The operation was aborted.');
    }
  }

  public abortSilent(): void {
    this.silent = true;
    this.abortRequest('The operation was aborted.');
  }

  public override deallocate(): void {
    if (!this.finished) {
      this.silent = true;
      this.abortRequest('The operation was aborted.');
    }
  }

  private handleHeaders(header: Object): void {
    if (this.finished || this.manualRedirectDone) {
      return;
    }
    let headerSource: Object = header;
    if (typeof header === 'string') {
      try {
        headerSource = JSON.parse(header as string) as Object;
      } catch {
        return;
      }
    }
    if (typeof headerSource !== 'object') {
      return;
    }
    const headerRecord = headerSource as Record<string, Object>;
    const parsedHeaders: string[][] = [];
    let statusLine = '';
    let location = '';
    let contentLength = -1;

    const keys = Object.keys(headerRecord);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const value = headerRecord[key];
      if (value === null || value === undefined) {
        continue;
      }
      const lower = key.toLowerCase();
      if (lower === 'status-line') {
        statusLine = String(value);
        continue;
      }
      if (lower.startsWith(':')) {
        continue;
      }
      if (Array.isArray(value)) {
        const items = value as Object[];
        for (let j = 0; j < items.length; j++) {
          const itemStr = String(items[j]);
          parsedHeaders.push([key, itemStr]);
          if (lower === 'location') {
            location = itemStr;
          }
        }
      } else {
        const strValue = String(value);
        parsedHeaders.push([key, strValue]);
        if (lower === 'location') {
          location = strValue;
        }
        if (lower === 'content-length') {
          const parsedLen = Number.parseInt(strValue, 10);
          if (!Number.isNaN(parsedLen) && parsedLen >= 0) {
            contentLength = parsedLen;
          }
        }
      }
    }

    this.rawHeaders = parsedHeaders;
    this.contentLength = contentLength;

    if (statusLine.length === 0) {
      if (this.redirect === 'manual' && location.length > 0 && deviceInfo.sdkApiVersion < 23) {
        this.statusCode = 302;
        this.statusText = defaultStatusText(302);
        this.settleHeaders();
        this.manualRedirectDone = true;
        this.finishRequest(true, '');
      }
      return;
    }

    const match = STATUS_LINE_REGEX.exec(statusLine.trim());
    if (!match) {
      return;
    }
    const code = Number.parseInt(match[1], 10);
    if (Number.isNaN(code)) {
      return;
    }
    if (code >= 100 && code < 200 && code !== 101) {
      return;
    }
    const reason = match.length > 2 && match[2] ? match[2].trim() : defaultStatusText(code);

    if (this.observationId.length > 0) {
      const parsedProtocol = parseNetworkProtocol(statusLine);
      if (parsedProtocol !== null) {
        this.observedProtocol = parsedProtocol;
      }
      this.observedResponseHeaderBytes = estimateResponseHeaderBytes(statusLine, parsedHeaders);
    }

    if (isRedirectStatus(code)) {
      if (this.redirect === 'error') {
        this.abortRequest('Redirect mode is set to error');
        return;
      }
      if (this.redirect === 'manual') {
        this.statusCode = code;
        this.statusText = reason;
        this.settleHeaders();
        this.manualRedirectDone = true;
        this.finishRequest(true, '');
        return;
      }
      if (location.length > 0) {
        const nextUrl = resolveRedirectUrl(this.currentUrl, location);
        if (this.observationId.length > 0) {
          this.observedRedirects.push(new ExpoNetworkRedirect(this.currentUrl, nextUrl, code));
        }
        this.redirected = true;
        this.currentUrl = nextUrl;
        this.statusCode = 0;
        this.statusText = '';
        this.rawHeaders = [];
        this.contentLength = -1;
        return;
      }
    }

    this.statusCode = code;
    this.statusText = reason;
    this.settleHeaders();
  }

  private handleDataChunk(chunk: ArrayBuffer): void {
    if (this.finished || this.manualRedirectDone || chunk.byteLength === 0) {
      return;
    }
    this.bytesReceived += chunk.byteLength;
    if (this.requestDone && !this.dataEnded && this.endTimer !== -1) {
      this.clearEndTimer();
      this.endTimer = setTimeout(() => {
        this.endTimer = -1;
        if (!this.finished) {
          this.finishRequest(true, '');
        }
      }, DATA_END_FALLBACK_MS);
    }
    this.response.handleChunk(chunk);
  }

  private handleDataEnd(): void {
    if (this.finished || this.manualRedirectDone) {
      return;
    }
    this.dataEnded = true;
    this.clearEndTimer();
    if (this.requestDone) {
      this.finishRequest(true, '');
    }
  }

  private handleRequestResolved(code: number): void {
    if (this.finished || this.manualRedirectDone) {
      return;
    }
    this.requestDone = true;
    if (code > 0) {
      this.statusCode = code;
      if (this.statusText.length === 0) {
        this.statusText = defaultStatusText(code);
      }
    }
    if (this.redirect === 'error' && (this.redirected || isRedirectStatus(code))) {
      this.abortRequest('Redirect mode is set to error');
      return;
    }
    if (!this.headersSettled) {
      this.settleHeaders();
    }
    if (
      this.dataEnded ||
      this.method === 'HEAD' ||
      code === 204 ||
      code === 304 ||
      (this.contentLength === 0 && this.bytesReceived === 0)
    ) {
      this.finishRequest(true, '');
      return;
    }
    this.clearEndTimer();
    this.endTimer = setTimeout(() => {
      this.endTimer = -1;
      if (!this.finished) {
        this.finishRequest(true, '');
      }
    }, DATA_END_FALLBACK_MS);
  }

  private handleRequestRejected(error: Object): void {
    if (this.finished || this.manualRedirectDone) {
      return;
    }
    const err = error as BusinessError;
    if (err.code === ERROR_MAX_REDIRECTS) {
      if (this.redirect === 'manual') {
        if (!this.headersSettled) {
          this.statusCode = this.statusCode > 0 ? this.statusCode : 302;
          this.statusText = this.statusText.length > 0 ? this.statusText : defaultStatusText(this.statusCode);
          this.settleHeaders();
        }
        this.finishRequest(true, '');
        return;
      }
      if (this.redirect === 'error') {
        this.abortRequest('Redirect mode is set to error');
        return;
      }
    }
    const message = err.message ? err.message : 'HTTP request failed (' + String(err.code) + ')';
    this.abortRequest(message);
  }

  private settleHeaders(): void {
    if (this.headersSettled) {
      return;
    }
    this.headersSettled = true;
    this.response.setMetadata(
      this.statusCode,
      this.statusText,
      this.currentUrl,
      this.redirected,
      this.rawHeaders
    );
    const resolve = this.resolveHeaders;
    this.resolveHeaders = null;
    this.rejectHeaders = null;
    if (resolve !== null) {
      resolve(this.response);
    }
  }

  private clearEndTimer(): void {
    if (this.endTimer !== -1) {
      clearTimeout(this.endTimer);
      this.endTimer = -1;
    }
  }

  private cleanupClient(): void {
    this.clearEndTimer();
    const client = this.client;
    this.client = null;
    if (client === null) {
      return;
    }
    try {
      client.off('headersReceive');
    } catch {
      // Ignore listener teardown errors on aborted clients.
    }
    try {
      client.off('dataReceive');
    } catch {
      // Ignore listener teardown errors on aborted clients.
    }
    try {
      client.off('dataEnd');
    } catch {
      // Ignore listener teardown errors on aborted clients.
    }
    try {
      client.destroy();
    } catch {
      // Ignore destroy errors if already torn down.
    }
  }

  private finishRequest(success: boolean, errorMessage: string): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    this.activeSet.delete(this);
    this.cleanupClient();
    if (this.observationId.length > 0) {
      const obsId = this.observationId;
      this.observationId = '';
      const completedAtMs = Date.now();
      const totalDuration = Math.max(0, completedAtMs - this.observedStartMs) / 1000.0;
      const obsStatus = this.statusCode > 0 ? this.statusCode : null;
      const obsResponseBytes = success
        ? (this.observedResponseHeaderBytes + this.bytesReceived)
        : (this.bytesReceived > 0 ? this.observedResponseHeaderBytes + this.bytesReceived : null);
      const obsError = success
        ? null
        : (errorMessage.length > 0 ? errorMessage : 'HTTP request failed');
      notifyNetworkRequestCompleted(
        new ExpoNetworkRequestCompleted(
          obsId,
          this.observedUrl,
          this.observedMethod,
          obsStatus,
          this.observedProtocol,
          this.observedRequestBytes,
          obsResponseBytes,
          obsError,
          this.observedStartMs,
          completedAtMs,
          totalDuration,
          this.observedRedirects
        )
      );
    }
    if (success) {
      this.response.handleComplete(
        this.statusCode,
        this.statusText,
        this.currentUrl,
        this.redirected,
        this.rawHeaders
      );
      return;
    }
    if (!this.headersSettled) {
      this.headersSettled = true;
      this.response.markFinished();
      const reject = this.rejectHeaders;
      this.resolveHeaders = null;
      this.rejectHeaders = null;
      if (reject !== null) {
        const code = this.silent ? 'ERR_FETCH_ABORTED' : 'ERR_FETCH_NETWORK';
        reject(new ExpoError(code, errorMessage));
      }
    } else if (!this.silent) {
      this.response.handleError(errorMessage);
    }
  }

  private abortRequest(reason: string): void {
    this.finishRequest(false, reason);
  }
}

export class FetchModule extends Module {
  private activeRequests: Set<ExpoFetchRequest> = new Set();

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoFetchModule');
      Class('NativeResponse', () => {
        Constructor((): ExpoFetchResponse => new ExpoFetchResponse());
        Property('bodyUsed', (args: Object[]): boolean => (args[0] as ExpoFetchResponse).bodyUsed);
        Property('_rawHeaders', (args: Object[]): string[][] => (args[0] as ExpoFetchResponse).rawHeaders);
        Property('status', (args: Object[]): number => (args[0] as ExpoFetchResponse).status);
        Property('statusText', (args: Object[]): string => (args[0] as ExpoFetchResponse).statusText);
        Property('url', (args: Object[]): string => (args[0] as ExpoFetchResponse).url);
        Property('redirected', (args: Object[]): boolean => (args[0] as ExpoFetchResponse).redirected);
        AsyncFunction('startStreaming', async (args: Object[]): Promise<Uint8Array | null> => {
          return await (args[0] as ExpoFetchResponse).startStreaming();
        });
        Function('cancelStreaming', (args: Object[]): null => {
          const reason = args.length > 1 && typeof args[1] === 'string' ? (args[1] as string) : '';
          (args[0] as ExpoFetchResponse).cancelStreaming(reason);
          return null;
        });
        AsyncFunction('arrayBuffer', async (args: Object[]): Promise<ArrayBuffer> => {
          return await (args[0] as ExpoFetchResponse).arrayBuffer();
        });
        AsyncFunction('text', async (args: Object[]): Promise<string> => {
          return await (args[0] as ExpoFetchResponse).text();
        });
      });
      Class('NativeRequest', () => {
        Constructor((args: Object[]): ExpoFetchRequest => {
          const response = args.length > 0 ? args[0] : null;
          if (!(response instanceof ExpoFetchResponse)) {
            throw new ExpoError('ERR_FETCH_ARGS', 'NativeRequest expects a NativeResponse instance');
          }
          return new ExpoFetchRequest(response as ExpoFetchResponse, this.activeRequests);
        });
        AsyncFunction('start', async (args: Object[]): Promise<ExpoFetchResponse> => {
          const self = args[0] as ExpoFetchRequest;
          const url = args.length > 1 && typeof args[1] === 'string' ? (args[1] as string) : '';
          const init = args.length > 2 ? args[2] : undefined;
          const body = args.length > 3 ? args[3] : undefined;
          return await self.start(url, init, body);
        });
        Function('cancel', (args: Object[]): null => {
          (args[0] as ExpoFetchRequest).cancel();
          return null;
        });
      });
      OnDestroy(() => {
        const pending: ExpoFetchRequest[] = [];
        this.activeRequests.forEach((req: ExpoFetchRequest) => {
          pending.push(req);
        });
        this.activeRequests.clear();
        for (let i = 0; i < pending.length; i++) {
          pending[i].abortSilent();
        }
      });
    });
  }
}
