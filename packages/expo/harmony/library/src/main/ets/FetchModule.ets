import { http } from '@kit.NetworkKit';
import { util } from '@kit.ArkTS';
import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy
} from '@expo-rnoh/expo-modules-core';

const STATUS_LINE_REGEX = new RegExp('^HTTP/\\d+(?:\\.\\d+)?\\s+(\\d{3})(?:\\s+(.*))?$');
const HTTP_SCHEME_REGEX = new RegExp('^https?://', 'i');
const SCHEME_PREFIX_REGEX = new RegExp('^(https?:)//([^/]+)', 'i');
const DATA_END_FALLBACK_MS = 250;
const ERROR_MAX_REDIRECTS = 2300047;

class FetchStartResult {
  public status: number;
  public statusText: string;
  public url: string;
  public redirected: boolean;
  public rawHeaders: string[][];

  constructor(
    status: number,
    statusText: string,
    url: string,
    redirected: boolean,
    rawHeaders: string[][]
  ) {
    this.status = status;
    this.statusText = statusText;
    this.url = url;
    this.redirected = redirected;
    this.rawHeaders = rawHeaders;
  }
}

class FetchChunkEvent {
  public id: number;
  public data: string;

  constructor(id: number, data: string) {
    this.id = id;
    this.data = data;
  }
}

class FetchCompleteEvent {
  public id: number;
  public status: number;
  public statusText: string;
  public url: string;
  public redirected: boolean;
  public rawHeaders: string[][];

  constructor(
    id: number,
    status: number,
    statusText: string,
    url: string,
    redirected: boolean,
    rawHeaders: string[][]
  ) {
    this.id = id;
    this.status = status;
    this.statusText = statusText;
    this.url = url;
    this.redirected = redirected;
    this.rawHeaders = rawHeaders;
  }
}

class FetchErrorEvent {
  public id: number;
  public error: string;

  constructor(id: number, error: string) {
    this.id = id;
    this.error = error;
  }
}

class ActiveFetchRequest {
  public id: number;
  public client: http.HttpRequest;
  public method: string;
  public redirect: string;
  public currentUrl: string;
  public redirected: boolean = false;
  public statusCode: number = 0;
  public statusText: string = '';
  public rawHeaders: string[][] = [];
  public contentLength: number = -1;
  public bytesReceived: number = 0;
  public headersSettled: boolean = false;
  public dataEnded: boolean = false;
  public requestDone: boolean = false;
  public manualRedirectDone: boolean = false;
  public finished: boolean = false;
  public silent: boolean = false;
  public endTimer: number = -1;
  public resolveHeaders: (result: FetchStartResult) => void;
  public rejectHeaders: (error: Object) => void;

  constructor(
    id: number,
    client: http.HttpRequest,
    method: string,
    redirect: string,
    url: string,
    resolveHeaders: (result: FetchStartResult) => void,
    rejectHeaders: (error: Object) => void
  ) {
    this.id = id;
    this.client = client;
    this.method = method;
    this.redirect = redirect;
    this.currentUrl = url;
    this.resolveHeaders = resolveHeaders;
    this.rejectHeaders = rejectHeaders;
  }
}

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
  const prefix = slashIndex > scheme.length + 1 ? cleanBase.substring(0, slashIndex + 1) : scheme + '//' + host + '/';
  return prefix + location;
}

function buildRequestHeaders(rawHeaders: Object | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!Array.isArray(rawHeaders)) {
    return result;
  }
  const keyByLower: Map<string, string> = new Map();
  const entries = rawHeaders as Object[];
  for (const entry of entries) {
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

export class FetchModule extends Module {
  private requests: Map<number, ActiveFetchRequest> = new Map();
  private cancelledIds: Set<number> = new Set();
  private base64Helper: util.Base64Helper = new util.Base64Helper();

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoFetchModule');
      Events('didReceiveResponseData', 'didComplete', 'didFailWithError');
      AsyncFunction('start', async (args: Object[]): Promise<FetchStartResult> => {
        return this.startRequest(args);
      });
      Function('cancel', (args: Object[]): null => {
        const rawId: Object | null = args.length > 0 ? args[0] : null;
        if (rawId !== null && typeof rawId === 'number') {
          this.cancelRequest(rawId as number);
        }
        return null;
      });
      OnDestroy(() => {
        const pending: ActiveFetchRequest[] = [];
        this.requests.forEach((req: ActiveFetchRequest) => {
          pending.push(req);
        });
        this.requests.clear();
        this.cancelledIds.clear();
        for (const req of pending) {
          req.silent = true;
          this.abortRequest(req, 'The operation was aborted.');
        }
      });
    });
  }

  private cancelRequest(id: number): void {
    const req = this.requests.get(id);
    if (!req) {
      if (this.cancelledIds.size > 128) {
        this.cancelledIds.clear();
      }
      this.cancelledIds.add(id);
      return;
    }
    // No further events are delivered for a cancelled request; only a pending start() is rejected.
    req.silent = true;
    this.abortRequest(req, 'The operation was aborted.');
  }

  private startRequest(args: Object[]): Promise<FetchStartResult> {
    if (args.length < 2 || typeof args[0] !== 'number' || typeof args[1] !== 'string') {
      return Promise.reject(new ExpoError('ERR_FETCH_ARGS', 'Invalid fetch arguments'));
    }
    const id = args[0] as number;
    const url = args[1] as string;
    const rawMethod: string = args.length > 2 && typeof args[2] === 'string' ? (args[2] as string) : 'GET';
    const method = rawMethod.toUpperCase();
    const rawHeaders: Object | undefined = args.length > 3 ? args[3] : undefined;
    const bodyBase64: string | null = args.length > 4 && typeof args[4] === 'string' ? (args[4] as string) : null;
    const redirect: string = args.length > 5 && typeof args[5] === 'string' ? (args[5] as string) : 'follow';

    if (this.cancelledIds.has(id)) {
      this.cancelledIds.delete(id);
      return Promise.reject(new ExpoError('ERR_FETCH_ABORTED', 'The operation was aborted.'));
    }
    if (!url || !HTTP_SCHEME_REGEX.test(url)) {
      return Promise.reject(new ExpoError('ERR_FETCH_URL', 'Only http and https URLs are supported'));
    }
    if (redirect !== 'follow' && redirect !== 'error' && redirect !== 'manual') {
      return Promise.reject(new ExpoError('ERR_FETCH_REDIRECT', 'Invalid redirect mode: ' + redirect));
    }

    const options: http.HttpRequestOptions = {
      header: buildRequestHeaders(rawHeaders),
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

    if (bodyBase64 !== null && bodyBase64.length > 0 && method !== 'GET' && method !== 'HEAD') {
      try {
        const decoded = this.base64Helper.decodeSync(bodyBase64);
        const bodyBuffer = decoded.buffer.slice(
          decoded.byteOffset,
          decoded.byteOffset + decoded.byteLength
        ) as ArrayBuffer;
        options.extraData = bodyBuffer;
      } catch (error) {
        const err = error as Error;
        return Promise.reject(new ExpoError('ERR_FETCH_BODY', 'Failed to decode request body: ' + err.message));
      }
    }

    return new Promise<FetchStartResult>((resolve, reject) => {
      const client = http.createHttp();
      const req = new ActiveFetchRequest(id, client, method, redirect, url, resolve, reject);
      this.requests.set(id, req);

      try {
        client.on('headersReceive', (header: Object) => {
          this.handleHeaders(req, header);
        });
        client.on('dataReceive', (chunk: ArrayBuffer) => {
          this.handleDataChunk(req, chunk);
        });
        client.on('dataEnd', () => {
          this.handleDataEnd(req);
        });
        client.requestInStream(url, options).then((code: number) => {
          this.handleRequestResolved(req, code);
        }).catch((error: Object) => {
          this.handleRequestRejected(req, error);
        });
      } catch (error) {
        const err = error as BusinessError;
        const message = err.message ? err.message : 'Failed to start HTTP request';
        this.abortRequest(req, message);
      }
    });
  }

  private handleHeaders(req: ActiveFetchRequest, header: Object): void {
    if (req.finished || req.manualRedirectDone) {
      return;
    }
    let headerSource: Object = header;
    if (typeof header === 'string') {
      try {
        headerSource = JSON.parse(header as string) as Object;
      } catch (error) {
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

    for (const key of Object.keys(headerRecord)) {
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
        for (const item of items) {
          const itemStr = String(item);
          const pair: string[] = [key, itemStr];
          parsedHeaders.push(pair);
          if (lower === 'location') {
            location = itemStr;
          }
        }
      } else {
        const strValue = String(value);
        const pair: string[] = [key, strValue];
        parsedHeaders.push(pair);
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

    req.rawHeaders = parsedHeaders;
    req.contentLength = contentLength;

    if (statusLine.length === 0) {
      if (req.redirect === 'manual' && location.length > 0 && deviceInfo.sdkApiVersion < 23) {
        req.statusCode = 302;
        req.statusText = defaultStatusText(302);
        this.settleHeaders(req);
        req.manualRedirectDone = true;
        this.finishRequest(req, true, '');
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

    if (isRedirectStatus(code)) {
      if (req.redirect === 'error') {
        this.abortRequest(req, 'Redirect mode is set to error');
        return;
      }
      if (req.redirect === 'manual') {
        req.statusCode = code;
        req.statusText = reason;
        this.settleHeaders(req);
        req.manualRedirectDone = true;
        this.finishRequest(req, true, '');
        return;
      }
      if (location.length > 0) {
        req.redirected = true;
        req.currentUrl = resolveRedirectUrl(req.currentUrl, location);
        req.statusCode = 0;
        req.statusText = '';
        req.rawHeaders = [];
        req.contentLength = -1;
        return;
      }
    }

    req.statusCode = code;
    req.statusText = reason;
    this.settleHeaders(req);
  }

  private handleDataChunk(req: ActiveFetchRequest, chunk: ArrayBuffer): void {
    if (req.finished || req.manualRedirectDone || chunk.byteLength === 0) {
      return;
    }
    req.bytesReceived += chunk.byteLength;
    if (req.requestDone && !req.dataEnded && req.endTimer !== -1) {
      this.clearEndTimer(req);
      req.endTimer = setTimeout(() => {
        req.endTimer = -1;
        if (!req.finished) {
          this.finishRequest(req, true, '');
        }
      }, DATA_END_FALLBACK_MS);
    }
    try {
      const encoded = this.base64Helper.encodeToStringSync(new Uint8Array(chunk));
      this.sendEvent('didReceiveResponseData', new FetchChunkEvent(req.id, encoded));
    } catch (error) {
      const err = error as Error;
      this.abortRequest(req, 'Failed to encode response chunk: ' + err.message);
    }
  }

  private handleDataEnd(req: ActiveFetchRequest): void {
    if (req.finished || req.manualRedirectDone) {
      return;
    }
    req.dataEnded = true;
    this.clearEndTimer(req);
    if (req.requestDone) {
      this.finishRequest(req, true, '');
    }
  }

  private handleRequestResolved(req: ActiveFetchRequest, code: number): void {
    if (req.finished || req.manualRedirectDone) {
      return;
    }
    req.requestDone = true;
    if (code > 0) {
      req.statusCode = code;
      if (req.statusText.length === 0) {
        req.statusText = defaultStatusText(code);
      }
    }
    if (req.redirect === 'error' && (req.redirected || isRedirectStatus(code))) {
      this.abortRequest(req, 'Redirect mode is set to error');
      return;
    }
    if (!req.headersSettled) {
      this.settleHeaders(req);
    }
    if (
      req.dataEnded ||
      req.method === 'HEAD' ||
      code === 204 ||
      code === 304 ||
      (req.contentLength === 0 && req.bytesReceived === 0)
    ) {
      this.finishRequest(req, true, '');
      return;
    }
    this.clearEndTimer(req);
    req.endTimer = setTimeout(() => {
      req.endTimer = -1;
      if (!req.finished) {
        this.finishRequest(req, true, '');
      }
    }, DATA_END_FALLBACK_MS);
  }

  private handleRequestRejected(req: ActiveFetchRequest, error: Object): void {
    if (req.finished || req.manualRedirectDone) {
      return;
    }
    const err = error as BusinessError;
    if (err.code === ERROR_MAX_REDIRECTS) {
      if (req.redirect === 'manual') {
        if (!req.headersSettled) {
          req.statusCode = req.statusCode > 0 ? req.statusCode : 302;
          req.statusText = req.statusText.length > 0 ? req.statusText : defaultStatusText(req.statusCode);
          this.settleHeaders(req);
        }
        this.finishRequest(req, true, '');
        return;
      }
      if (req.redirect === 'error') {
        this.abortRequest(req, 'Redirect mode is set to error');
        return;
      }
    }
    const message = err.message ? err.message : 'HTTP request failed (' + String(err.code) + ')';
    this.abortRequest(req, message);
  }

  private settleHeaders(req: ActiveFetchRequest): void {
    if (req.headersSettled) {
      return;
    }
    req.headersSettled = true;
    req.resolveHeaders(
      new FetchStartResult(req.statusCode, req.statusText, req.currentUrl, req.redirected, req.rawHeaders)
    );
  }

  private clearEndTimer(req: ActiveFetchRequest): void {
    if (req.endTimer !== -1) {
      clearTimeout(req.endTimer);
      req.endTimer = -1;
    }
  }

  private cleanupClient(req: ActiveFetchRequest): void {
    this.clearEndTimer(req);
    try {
      req.client.off('headersReceive');
    } catch (error) {
      // Ignore listener teardown errors on aborted clients.
    }
    try {
      req.client.off('dataReceive');
    } catch (error) {
      // Ignore listener teardown errors on aborted clients.
    }
    try {
      req.client.off('dataEnd');
    } catch (error) {
      // Ignore listener teardown errors on aborted clients.
    }
    try {
      req.client.destroy();
    } catch (error) {
      // Ignore destroy errors if already torn down.
    }
  }

  private finishRequest(req: ActiveFetchRequest, success: boolean, errorMessage: string): void {
    if (req.finished) {
      return;
    }
    req.finished = true;
    this.requests.delete(req.id);
    this.cleanupClient(req);
    if (success) {
      this.sendEvent(
        'didComplete',
        new FetchCompleteEvent(
          req.id,
          req.statusCode,
          req.statusText,
          req.currentUrl,
          req.redirected,
          req.rawHeaders
        )
      );
      return;
    }
    if (!req.headersSettled) {
      req.headersSettled = true;
      const code = req.silent ? 'ERR_FETCH_ABORTED' : 'ERR_FETCH_NETWORK';
      req.rejectHeaders(new ExpoError(code, errorMessage));
    } else if (!req.silent) {
      this.sendEvent('didFailWithError', new FetchErrorEvent(req.id, errorMessage));
    }
  }

  private abortRequest(req: ActiveFetchRequest, reason: string): void {
    this.finishRequest(req, false, reason);
  }
}
