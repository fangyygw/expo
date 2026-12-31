import { util } from '@kit.ArkTS';
import { http } from '@kit.NetworkKit';
import {
  HotReloadConfig,
  JSBundleProvider,
  JSBundleProviderError,
  MetroJSBundleProviderError,
  RNOHCoreContext
} from '@rnoh/react-native-openharmony';
import { formatServerLabel } from './DevLoadingBanner';

const STATE_PREAMBLE: number = 0;
const STATE_PART_HEADERS: number = 1;
const STATE_PROGRESS_BODY: number = 2;
const STATE_FINAL_BODY: number = 3;
const STATE_DONE: number = 4;

interface MetroProgressPayload {
  done?: number;
  total?: number;
  percent?: number;
  ratio?: number;
}

interface MetroErrorPayload {
  message?: string;
  stack?: string;
}

interface ParsedPartHeaders {
  contentType: string;
  contentLength: number;
  httpStatus: number;
}

function concatUint8Arrays(a: Uint8Array, b: Uint8Array): Uint8Array {
  if (a.byteLength === 0) {
    return b;
  }
  if (b.byteLength === 0) {
    return a;
  }
  const merged = new Uint8Array(a.byteLength + b.byteLength);
  merged.set(a, 0);
  merged.set(b, a.byteLength);
  return merged;
}

function joinChunks(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (let i = 0; i < chunks.length; i++) {
    total += chunks[i].byteLength;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    out.set(chunks[i], offset);
    offset += chunks[i].byteLength;
  }
  return out;
}

function asciiBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    out[i] = text.charCodeAt(i) & 0xff;
  }
  return out;
}

function indexOfBytes(haystack: Uint8Array, needle: Uint8Array, fromIndex: number = 0): number {
  const hLen = haystack.byteLength;
  const nLen = needle.byteLength;
  if (nLen === 0 || hLen < nLen || fromIndex < 0) {
    return -1;
  }
  const first = needle[0];
  const limit = hLen - nLen;
  for (let i = fromIndex; i <= limit; i++) {
    if (haystack[i] !== first) {
      continue;
    }
    let matched = true;
    for (let j = 1; j < nLen; j++) {
      if (haystack[i + j] !== needle[j]) {
        matched = false;
        break;
      }
    }
    if (matched) {
      return i;
    }
  }
  return -1;
}

function getHeaderCaseInsensitive(headers: Object | undefined, targetLower: string): string {
  if (headers === undefined || headers === null) {
    return '';
  }
  const record = headers as Record<string, Object>;
  const keys = Object.keys(record);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (k.toLowerCase() === targetLower) {
      const val = record[k];
      if (val !== undefined && val !== null) {
        return String(val);
      }
    }
  }
  return '';
}

function extractMultipartBoundary(contentType: string): string {
  if (contentType.length === 0) {
    return '';
  }
  const lower = contentType.toLowerCase();
  if (!lower.includes('multipart/mixed')) {
    return '';
  }
  const quoted = new RegExp('boundary="([^"]+)"', 'i').exec(contentType);
  if (quoted && quoted[1]) {
    return quoted[1];
  }
  const unquoted = new RegExp('boundary=([^;\\s]+)', 'i').exec(contentType);
  if (unquoted && unquoted[1]) {
    return unquoted[1];
  }
  return '';
}

function parsePartHeaderBlock(rawText: string): ParsedPartHeaders {
  let contentType = '';
  let contentLength = -1;
  let httpStatus = 200;
  const lines = rawText.split('\r\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const sep = line.indexOf(':');
    if (sep <= 0) {
      continue;
    }
    const name = line.slice(0, sep).trim().toLowerCase();
    const val = line.slice(sep + 1).trim();
    if (name === 'content-type') {
      contentType = val;
    } else if (name === 'content-length') {
      const parsed = Number.parseInt(val, 10);
      if (Number.isFinite(parsed) && parsed >= 0) {
        contentLength = parsed;
      }
    } else if (name === 'x-http-status') {
      const parsedStatus = Number.parseInt(val, 10);
      if (Number.isFinite(parsedStatus) && parsedStatus > 0) {
        httpStatus = parsedStatus;
      }
    }
  }
  return {
    contentType: contentType,
    contentLength: contentLength,
    httpStatus: httpStatus
  };
}

function stripAnsiCodes(text: string): string {
  return text.replace(new RegExp('\\u001b\\[[0-9;]*[a-zA-Z]', 'g'), '');
}

function throwFormattedMetroError(body: Uint8Array, statusCode: number, bundleUrl: string): never {
  const decoder = util.TextDecoder.create('utf-8');
  const bodyString = decoder.decodeToString(body);
  let whatHappened = '';
  let customStack = '';
  try {
    const err = JSON.parse(bodyString) as MetroErrorPayload;
    if (typeof err.message === 'string' && err.message.length > 0) {
      whatHappened = stripAnsiCodes(err.message);
      if (typeof err.stack === 'string') {
        customStack = stripAnsiCodes(err.stack.replace(err.message, ''));
      }
    } else {
      whatHappened =
        'The development server returned response error code: ' +
        String(statusCode) +
        '\n\nURL: ' +
        bundleUrl +
        '\n\nBody:\n' +
        bodyString;
    }
  } catch (_error) {
    whatHappened =
      'The development server returned response error code: ' +
      String(statusCode) +
      '\n\nURL: ' +
      bundleUrl +
      '\n\nBody:\n' +
      bodyString;
  }
  throw new MetroJSBundleProviderError({
    whatHappened: whatHappened,
    customStack: customStack,
    howCanItBeFixed: []
  });
}

export class ExpoMetroBundleProvider extends JSBundleProvider {
  private readonly inner: JSBundleProvider;

  constructor(inner: JSBundleProvider) {
    super();
    this.inner = inner;
  }

  public getURL(): string {
    return this.inner.getURL();
  }

  public getAppKeys(): string[] {
    return this.inner.getAppKeys();
  }

  public getHotReloadConfig(): HotReloadConfig | null {
    return this.inner.getHotReloadConfig();
  }

  public getHumanFriendlyURL(): string {
    const host = formatServerLabel(this.getURL());
    if (host.length > 0) {
      return host;
    }
    return this.inner.getHumanFriendlyURL();
  }

  private emitLoadingMessage(message: string): boolean {
    const rnoh = AppStorage.get<RNOHCoreContext>('RNOHCoreContext');
    if (rnoh !== undefined) {
      rnoh.devToolsController.eventEmitter.emit('SHOW_DEV_LOADING_VIEW', -1, message);
      return true;
    }
    return false;
  }

  public async getBundle(
    onProgress?: (progress: number) => void,
    _onProviderSwitch?: (currentProvider: JSBundleProvider) => void
  ): Promise<ArrayBuffer> {
    const bundleUrl = this.getURL();
    const hostLabel = this.getHumanFriendlyURL();

    return new Promise<ArrayBuffer>((resolve, reject) => {
      const httpRequest = http.createHttp();
      const decoder = util.TextDecoder.create('utf-8');
      const crlf2 = asciiBytes('\r\n\r\n');

      let cleanedUp = false;
      let headersReceived = false;
      let dataEnded = false;
      let responseCode: number | undefined = undefined;

      let isMultipart = false;
      let boundaryDash = new Uint8Array(0);
      let crlfBoundaryDash = new Uint8Array(0);
      let parseState = STATE_PREAMBLE;
      let pending = new Uint8Array(0);

      let outerContentLength = -1;
      let partContentLength = -1;
      let finalHttpStatus = 200;
      let finalBuffer: Uint8Array | null = null;
      let finalWritten = 0;
      let finalChunks: Uint8Array[] = [];

      let lastReportedPct = -1;
      let lastReportTime = 0;
      let lastPhase = '';

      const reportStage = (phase: string, pct: number, detail: string): void => {
        const now = Date.now();
        const clampedPct = Math.max(0, Math.min(100, Math.round(pct)));
        if (
          phase === lastPhase &&
          clampedPct === lastReportedPct &&
          clampedPct < 100
        ) {
          return;
        }
        if (
          phase === lastPhase &&
          clampedPct < 100 &&
          now - lastReportTime < 40 &&
          clampedPct - lastReportedPct < 2
        ) {
          return;
        }
        lastPhase = phase;
        lastReportedPct = clampedPct;
        lastReportTime = now;
        const msg =
          detail.length > 0
            ? phase + ' ' + hostLabel + ' (' + String(clampedPct) + '% · ' + detail + ')'
            : phase + ' ' + hostLabel + ' (' + String(clampedPct) + '%)';
        if (!this.emitLoadingMessage(msg) && onProgress !== undefined) {
          onProgress(clampedPct / 100);
        }
      };

      const cleanUp = (): void => {
        if (cleanedUp) {
          return;
        }
        cleanedUp = true;
        try {
          httpRequest.off('headersReceive');
          httpRequest.off('dataReceive');
          httpRequest.off('dataEnd');
          httpRequest.destroy();
        } catch (_error) {
          // Ignore cleanup errors.
        }
      };

      const handleProgressJson = (bytes: Uint8Array): void => {
        try {
          const text = decoder.decodeToString(bytes).trim();
          if (text.length === 0) {
            return;
          }
          const payload = JSON.parse(text) as MetroProgressPayload;
          let pct = -1;
          if (typeof payload.percent === 'number' && Number.isFinite(payload.percent)) {
            pct = payload.percent;
          } else if (typeof payload.ratio === 'number' && Number.isFinite(payload.ratio)) {
            pct = payload.ratio * 100;
          } else if (
            typeof payload.done === 'number' &&
            typeof payload.total === 'number' &&
            payload.total > 0
          ) {
            pct = (payload.done / payload.total) * 100;
          }
          if (pct >= 0) {
            const detail =
              typeof payload.done === 'number' &&
              typeof payload.total === 'number' &&
              payload.total > 0
                ? String(payload.done) + '/' + String(payload.total)
                : '';
            reportStage('Bundling', pct, detail);
          }
        } catch (_error) {
          // Ignore malformed progress chunks.
        }
      };

      const appendFinalBytes = (bytes: Uint8Array): void => {
        if (bytes.byteLength === 0) {
          return;
        }
        if (finalBuffer !== null && partContentLength > 0) {
          const remaining = partContentLength - finalWritten;
          if (remaining > 0) {
            const toCopy = Math.min(bytes.byteLength, remaining);
            finalBuffer.set(bytes.subarray(0, toCopy), finalWritten);
            finalWritten += toCopy;
            const pct = (finalWritten / partContentLength) * 100;
            reportStage('Downloading', pct, '');
          }
          if (finalWritten >= partContentLength) {
            parseState = STATE_DONE;
          }
        } else {
          finalChunks.push(bytes);
          finalWritten += bytes.byteLength;
          if (!isMultipart && outerContentLength > 0) {
            const pct = (finalWritten / outerContentLength) * 100;
            reportStage('Downloading', pct, '');
          }
        }
      };

      const processMultipartPending = (): void => {
        while (parseState !== STATE_DONE) {
          if (parseState === STATE_PREAMBLE) {
            const idx = indexOfBytes(pending, boundaryDash, 0);
            if (idx === -1) {
              const keep = Math.max(0, boundaryDash.byteLength + 4);
              if (pending.byteLength > keep) {
                pending = pending.subarray(pending.byteLength - keep);
              }
              return;
            }
            const afterBoundary = idx + boundaryDash.byteLength;
            if (pending.byteLength < afterBoundary + 2) {
              return;
            }
            if (pending[afterBoundary] === 0x2d && pending[afterBoundary + 1] === 0x2d) {
              parseState = STATE_DONE;
              pending = new Uint8Array(0);
              return;
            }
            if (pending[afterBoundary] === 0x0d && pending[afterBoundary + 1] === 0x0a) {
              pending = pending.subarray(afterBoundary + 2);
              parseState = STATE_PART_HEADERS;
              continue;
            }
            pending = pending.subarray(afterBoundary);
            parseState = STATE_PART_HEADERS;
          } else if (parseState === STATE_PART_HEADERS) {
            const headerEnd = indexOfBytes(pending, crlf2, 0);
            if (headerEnd === -1) {
              return;
            }
            const headerText = decoder.decodeToString(pending.subarray(0, headerEnd));
            pending = pending.subarray(headerEnd + 4);
            const parsed = parsePartHeaderBlock(headerText);
            const ctLower = parsed.contentType.toLowerCase();
            const isProgressPart =
              ctLower.includes('application/json') && parsed.httpStatus < 400;
            if (isProgressPart) {
              parseState = STATE_PROGRESS_BODY;
              continue;
            }
            finalHttpStatus = parsed.httpStatus;
            partContentLength = parsed.contentLength;
            finalWritten = 0;
            finalChunks = [];
            if (partContentLength > 0) {
              finalBuffer = new Uint8Array(partContentLength);
            } else {
              finalBuffer = null;
            }
            parseState = STATE_FINAL_BODY;
            if (pending.byteLength > 0) {
              const carry = pending;
              pending = new Uint8Array(0);
              appendFinalBytes(carry);
            }
            return;
          } else if (parseState === STATE_PROGRESS_BODY) {
            const nextBoundary = indexOfBytes(pending, crlfBoundaryDash, 0);
            if (nextBoundary === -1) {
              return;
            }
            handleProgressJson(pending.subarray(0, nextBoundary));
            const afterBoundary = nextBoundary + crlfBoundaryDash.byteLength;
            if (pending.byteLength < afterBoundary + 2) {
              pending = pending.subarray(nextBoundary);
              return;
            }
            if (pending[afterBoundary] === 0x2d && pending[afterBoundary + 1] === 0x2d) {
              parseState = STATE_DONE;
              pending = new Uint8Array(0);
              return;
            }
            if (pending[afterBoundary] === 0x0d && pending[afterBoundary + 1] === 0x0a) {
              pending = pending.subarray(afterBoundary + 2);
              parseState = STATE_PART_HEADERS;
              continue;
            }
            pending = pending.subarray(afterBoundary);
            parseState = STATE_PART_HEADERS;
          } else {
            return;
          }
        }
      };

      const finish = (): void => {
        if (!dataEnded || responseCode === undefined) {
          return;
        }
        const status = responseCode;
        cleanUp();

        let bodyBytes: Uint8Array;
        if (isMultipart) {
          if (finalBuffer !== null) {
            bodyBytes =
              finalWritten < finalBuffer.byteLength
                ? finalBuffer.subarray(0, finalWritten)
                : finalBuffer;
          } else {
            const raw = joinChunks(finalChunks);
            const endMarker = indexOfBytes(raw, crlfBoundaryDash, 0);
            bodyBytes = endMarker >= 0 ? raw.subarray(0, endMarker) : raw;
          }
        } else {
          if (finalBuffer !== null && finalChunks.length === 0) {
            bodyBytes =
              finalWritten < finalBuffer.byteLength
                ? finalBuffer.subarray(0, finalWritten)
                : finalBuffer;
          } else {
            bodyBytes = joinChunks(finalChunks);
          }
        }

        if (status !== 200) {
          try {
            throwFormattedMetroError(bodyBytes, status, bundleUrl);
          } catch (err) {
            reject(err as Error);
          }
          return;
        }
        if (isMultipart && finalHttpStatus !== 200) {
          try {
            throwFormattedMetroError(bodyBytes, finalHttpStatus, bundleUrl);
          } catch (err) {
            reject(err as Error);
          }
          return;
        }

        this.emitLoadingMessage('Starting app (100%)');
        if (
          bodyBytes.byteOffset === 0 &&
          bodyBytes.byteLength === bodyBytes.buffer.byteLength
        ) {
          resolve(bodyBytes.buffer);
        } else {
          resolve(bodyBytes.slice().buffer);
        }
      };

      httpRequest.on('headersReceive', (header: Object) => {
        headersReceived = true;
        const ct = getHeaderCaseInsensitive(header, 'content-type');
        const boundary = extractMultipartBoundary(ct);
        if (boundary.length > 0) {
          isMultipart = true;
          boundaryDash = asciiBytes('--' + boundary);
          crlfBoundaryDash = asciiBytes('\r\n--' + boundary);
          parseState = STATE_PREAMBLE;
        } else {
          isMultipart = false;
          const clStr = getHeaderCaseInsensitive(header, 'content-length');
          const cl = Number.parseInt(clStr, 10);
          if (Number.isFinite(cl) && cl > 0) {
            outerContentLength = cl;
            partContentLength = cl;
            finalBuffer = new Uint8Array(cl);
          }
        }
      });

      httpRequest.on('dataReceive', (chunk: ArrayBuffer) => {
        const bytes = new Uint8Array(chunk);
        if (bytes.byteLength === 0) {
          return;
        }
        if (!headersReceived) {
          // Defensive fallback if dataReceive arrives before headersReceive.
          finalChunks.push(bytes);
          finalWritten += bytes.byteLength;
          return;
        }
        if (isMultipart) {
          if (parseState === STATE_FINAL_BODY) {
            appendFinalBytes(bytes);
          } else if (parseState !== STATE_DONE) {
            pending = concatUint8Arrays(pending, bytes);
            processMultipartPending();
          }
        } else {
          if (finalBuffer !== null && finalWritten + bytes.byteLength <= finalBuffer.byteLength) {
            finalBuffer.set(bytes, finalWritten);
            finalWritten += bytes.byteLength;
            if (outerContentLength > 0) {
              reportStage('Downloading', (finalWritten / outerContentLength) * 100, '');
            }
          } else {
            if (finalBuffer !== null) {
              finalChunks.push(finalBuffer.subarray(0, finalWritten));
              finalBuffer = null;
            }
            finalChunks.push(bytes);
            finalWritten += bytes.byteLength;
            if (outerContentLength > 0) {
              reportStage('Downloading', (finalWritten / outerContentLength) * 100, '');
            }
          }
        }
      });

      httpRequest.on('dataEnd', () => {
        dataEnded = true;
        finish();
      });

      const reqHeaders: Record<string, string> = {
        'Accept': 'multipart/mixed'
      };
      const reqOptions: http.HttpRequestOptions = {
        method: http.RequestMethod.GET,
        header: reqHeaders,
        usingCache: false,
        connectTimeout: 30000,
        readTimeout: 180000
      };

      try {
        httpRequest.requestInStream(bundleUrl, reqOptions, (err, code) => {
          if (err) {
            cleanUp();
            const hot = this.getHotReloadConfig();
            const suggestions: string[] = [
              'Is Metro server running? Did you run `npx expo start`?'
            ];
            if (hot !== null && (hot.host === 'localhost' || hot.host === '127.0.0.1')) {
              suggestions.push(
                'Try forwarding data from device port to host port (hdc rport tcp:' +
                  String(hot.port) +
                  ' tcp:' +
                  String(hot.port) +
                  ')'
              );
            }
            reject(
              new JSBundleProviderError({
                whatHappened: "Couldn't load JSBundle from " + bundleUrl,
                extraData: err,
                howCanItBeFixed: suggestions
              })
            );
            return;
          }
          responseCode = code;
          finish();
        });
      } catch (error) {
        cleanUp();
        reject(
          new JSBundleProviderError({
            whatHappened: "Couldn't load JSBundle from " + bundleUrl,
            extraData: error,
            howCanItBeFixed: ['Is Metro server running? Did you run `npx expo start`?']
          })
        );
      }
    });
  }
}
