export const EXPO_APP_METRICS_SKIP_HEADER: string = 'Expo-AppMetrics-Skip';

export class ExpoNetworkRedirect {
  public fromUrl: string;
  public toUrl: string;
  public statusCode: number;

  constructor(fromUrl: string, toUrl: string, statusCode: number) {
    this.fromUrl = fromUrl;
    this.toUrl = toUrl;
    this.statusCode = statusCode;
  }
}

export class ExpoNetworkRequestStarted {
  public id: string;
  public url: string;
  public method: string;
  public startedAtMs: number;

  constructor(id: string, url: string, method: string, startedAtMs: number) {
    this.id = id;
    this.url = url;
    this.method = method;
    this.startedAtMs = startedAtMs;
  }
}

export class ExpoNetworkRequestCompleted {
  public id: string;
  public url: string;
  public method: string;
  public statusCode: number | null;
  public networkProtocol: string | null;
  public requestBytesSent: number | null;
  public responseBytesReceived: number | null;
  public errorDescription: string | null;
  public startedAtMs: number;
  public completedAtMs: number;
  public totalDuration: number;
  public redirects: ExpoNetworkRedirect[];

  constructor(
    id: string,
    url: string,
    method: string,
    statusCode: number | null,
    networkProtocol: string | null,
    requestBytesSent: number | null,
    responseBytesReceived: number | null,
    errorDescription: string | null,
    startedAtMs: number,
    completedAtMs: number,
    totalDuration: number,
    redirects: ExpoNetworkRedirect[]
  ) {
    this.id = id;
    this.url = url;
    this.method = method;
    this.statusCode = statusCode;
    this.networkProtocol = networkProtocol;
    this.requestBytesSent = requestBytesSent;
    this.responseBytesReceived = responseBytesReceived;
    this.errorDescription = errorDescription;
    this.startedAtMs = startedAtMs;
    this.completedAtMs = completedAtMs;
    this.totalDuration = totalDuration;
    this.redirects = redirects;
  }
}

export interface ExpoNetworkRequestListener {
  onRequestStarted(event: ExpoNetworkRequestStarted): void;
  onRequestCompleted(event: ExpoNetworkRequestCompleted): void;
}

const networkRequestListeners: Set<ExpoNetworkRequestListener> = new Set();

export function addNetworkRequestListener(listener: ExpoNetworkRequestListener): void {
  networkRequestListeners.add(listener);
}

export function removeNetworkRequestListener(listener: ExpoNetworkRequestListener): void {
  networkRequestListeners.delete(listener);
}

export function hasNetworkRequestListeners(): boolean {
  return networkRequestListeners.size > 0;
}

export function notifyNetworkRequestStarted(event: ExpoNetworkRequestStarted): void {
  if (networkRequestListeners.size === 0) {
    return;
  }
  const snapshot: ExpoNetworkRequestListener[] = [];
  networkRequestListeners.forEach((listener: ExpoNetworkRequestListener) => {
    snapshot.push(listener);
  });
  for (let i = 0; i < snapshot.length; i++) {
    try {
      snapshot[i].onRequestStarted(event);
    } catch {
      // Observability listeners must never interrupt active network requests.
    }
  }
}

export function notifyNetworkRequestCompleted(event: ExpoNetworkRequestCompleted): void {
  if (networkRequestListeners.size === 0) {
    return;
  }
  const snapshot: ExpoNetworkRequestListener[] = [];
  networkRequestListeners.forEach((listener: ExpoNetworkRequestListener) => {
    snapshot.push(listener);
  });
  for (let i = 0; i < snapshot.length; i++) {
    try {
      snapshot[i].onRequestCompleted(event);
    } catch {
      // Observability listeners must never interrupt active network requests.
    }
  }
}
