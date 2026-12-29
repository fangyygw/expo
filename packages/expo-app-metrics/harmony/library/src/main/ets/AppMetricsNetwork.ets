import {
  addNetworkRequestListener,
  ExpoNetworkRedirect,
  ExpoNetworkRequestCompleted,
  ExpoNetworkRequestListener,
  ExpoNetworkRequestStarted,
  removeNetworkRequestListener,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';

export class ObservedRedirectPayload {
  public fromUrl: string;
  public toUrl: string;
  public statusCode: number;

  constructor(fromUrl: string, toUrl: string, statusCode: number) {
    this.fromUrl = fromUrl;
    this.toUrl = toUrl;
    this.statusCode = statusCode;
  }
}

export class RequestStartedPayload {
  public id: string;
  public url: string;
  public method: string;
  public startedAt: string;

  constructor(id: string, url: string, method: string, startedAt: string) {
    this.id = id;
    this.url = url;
    this.method = method;
    this.startedAt = startedAt;
  }
}

export class RequestCompletedPayload {
  public id: string;
  public url: string;
  public method: string;
  public statusCode: number | null;
  public networkProtocol: string | null;
  public requestBytesSent: number | null;
  public responseBytesReceived: number | null;
  public errorDescription: string | null;
  public startedAt: string;
  public completedAt: string;
  public totalDuration: number;
  public redirects: ObservedRedirectPayload[];

  constructor(
    id: string,
    url: string,
    method: string,
    statusCode: number | null,
    networkProtocol: string | null,
    requestBytesSent: number | null,
    responseBytesReceived: number | null,
    errorDescription: string | null,
    startedAt: string,
    completedAt: string,
    totalDuration: number,
    redirects: ObservedRedirectPayload[]
  ) {
    this.id = id;
    this.url = url;
    this.method = method;
    this.statusCode = statusCode;
    this.networkProtocol = networkProtocol;
    this.requestBytesSent = requestBytesSent;
    this.responseBytesReceived = responseBytesReceived;
    this.errorDescription = errorDescription;
    this.startedAt = startedAt;
    this.completedAt = completedAt;
    this.totalDuration = totalDuration;
    this.redirects = redirects;
  }
}

export function isoUtcSeconds(ms: number): string {
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  const iso = new Date(safeMs).toISOString();
  const dotIndex = iso.indexOf('.');
  return dotIndex >= 0 ? iso.slice(0, dotIndex) + 'Z' : iso;
}

function findAuthorityEnd(rawUrl: string, start: number): number {
  let end = rawUrl.length;
  const slash = rawUrl.indexOf('/', start);
  if (slash >= 0 && slash < end) {
    end = slash;
  }
  const query = rawUrl.indexOf('?', start);
  if (query >= 0 && query < end) {
    end = query;
  }
  const hash = rawUrl.indexOf('#', start);
  if (hash >= 0 && hash < end) {
    end = hash;
  }
  return end;
}

export function sanitizeObservedUrl(rawUrl: string): string {
  const schemeEnd = rawUrl.indexOf('://');
  if (schemeEnd < 0) {
    return rawUrl;
  }
  const authStart = schemeEnd + 3;
  const authEnd = findAuthorityEnd(rawUrl, authStart);
  const authority = rawUrl.slice(authStart, authEnd);
  const atIndex = authority.lastIndexOf('@');
  if (atIndex < 0) {
    return rawUrl;
  }
  return rawUrl.slice(0, authStart) + authority.slice(atIndex + 1) + rawUrl.slice(authEnd);
}

export function extractHostLower(rawUrl: string): string {
  const schemeEnd = rawUrl.indexOf('://');
  const authStart = schemeEnd >= 0 ? schemeEnd + 3 : 0;
  const authEnd = findAuthorityEnd(rawUrl, authStart);
  let authority = rawUrl.slice(authStart, authEnd);
  const atIndex = authority.lastIndexOf('@');
  if (atIndex >= 0) {
    authority = authority.slice(atIndex + 1);
  }
  if (authority.startsWith('[')) {
    const closeBracket = authority.indexOf(']');
    if (closeBracket > 1) {
      return authority.slice(1, closeBracket).toLowerCase();
    }
  }
  const colonIndex = authority.lastIndexOf(':');
  if (colonIndex >= 0) {
    authority = authority.slice(0, colonIndex);
  }
  return authority.trim().toLowerCase();
}

export class ExpoNetworkFilter {
  public readonly hosts: Set<string> | null;
  public readonly methods: Set<string> | null;

  constructor(hosts: Set<string> | null, methods: Set<string> | null) {
    this.hosts = hosts;
    this.methods = methods;
  }

  public static fromRaw(rawFilter: Object | null | undefined): ExpoNetworkFilter | null {
    if (rawFilter === null || rawFilter === undefined || typeof rawFilter !== 'object') {
      return null;
    }
    const rec = rawFilter as Record<string, Object>;
    let hosts: Set<string> | null = null;
    let methods: Set<string> | null = null;
    const rawHosts = rec['hosts'];
    if (Array.isArray(rawHosts)) {
      hosts = new Set<string>();
      const list = rawHosts as Object[];
      for (let i = 0; i < list.length; i++) {
        if (typeof list[i] === 'string') {
          hosts.add((list[i] as string).trim().toLowerCase());
        }
      }
    }
    const rawMethods = rec['methods'];
    if (Array.isArray(rawMethods)) {
      methods = new Set<string>();
      const list = rawMethods as Object[];
      for (let i = 0; i < list.length; i++) {
        if (typeof list[i] === 'string') {
          methods.add((list[i] as string).trim().toUpperCase());
        }
      }
    }
    if (hosts === null && methods === null) {
      return null;
    }
    return new ExpoNetworkFilter(hosts, methods);
  }

  public matches(url: string, method: string): boolean {
    if (this.hosts !== null) {
      const host = extractHostLower(url);
      if (!this.hosts.has(host)) {
        return false;
      }
    }
    if (this.methods !== null) {
      if (!this.methods.has(method.toUpperCase())) {
        return false;
      }
    }
    return true;
  }
}

export class ExpoNetworkRequestObserver extends SharedObject {
  private filter: ExpoNetworkFilter | null;
  private activeEvents: Set<string> = new Set();

  constructor(rawFilter: Object | null | undefined) {
    super();
    this.__expo_module_name__ = 'ExpoAppMetrics';
    this.__expo_class_name__ = 'NetworkRequestObserver';
    this.filter = ExpoNetworkFilter.fromRaw(rawFilter);
  }

  public setFilter(rawFilter: Object | null | undefined): void {
    this.filter = ExpoNetworkFilter.fromRaw(rawFilter);
  }

  public matches(url: string, method: string): boolean {
    return this.filter === null ? true : this.filter.matches(url, method);
  }

  public override onStartListeningToEvent(eventName: string): void {
    if (eventName !== 'requestStarted' && eventName !== 'requestCompleted') {
      return;
    }
    const wasInactive = this.activeEvents.size === 0;
    this.activeEvents.add(eventName);
    if (wasInactive) {
      ExpoNetworkRequestMonitor.shared.addObserver(this);
    }
  }

  public override onStopListeningToEvent(eventName: string): void {
    if (!this.activeEvents.delete(eventName)) {
      return;
    }
    if (this.activeEvents.size === 0) {
      ExpoNetworkRequestMonitor.shared.removeObserver(this);
    }
  }

  public override sharedObjectDidRelease(): void {
    this.activeEvents.clear();
    ExpoNetworkRequestMonitor.shared.removeObserver(this);
    super.sharedObjectDidRelease();
  }

  public emitStarted(payload: RequestStartedPayload): void {
    this.emit('requestStarted', payload);
  }

  public emitCompleted(payload: RequestCompletedPayload): void {
    this.emit('requestCompleted', payload);
  }
}

export class ExpoNetworkRequestMonitor implements ExpoNetworkRequestListener {
  public static readonly shared: ExpoNetworkRequestMonitor = new ExpoNetworkRequestMonitor();
  private observers: Set<ExpoNetworkRequestObserver> = new Set();
  private inFlight: Map<string, ExpoNetworkRequestObserver[]> = new Map();
  private onActiveChange: ((active: boolean) => void) | null = null;
  private isHooked: boolean = false;

  public setActiveChangeHandler(handler: ((active: boolean) => void) | null): void {
    this.onActiveChange = handler;
  }

  public hasObservers(): boolean {
    return this.observers.size > 0;
  }

  public addObserver(observer: ExpoNetworkRequestObserver): void {
    const wasEmpty = this.observers.size === 0;
    this.observers.add(observer);
    if (wasEmpty && !this.isHooked) {
      this.isHooked = true;
      addNetworkRequestListener(this);
      this.notifyActive(true);
    }
  }

  public removeObserver(observer: ExpoNetworkRequestObserver): void {
    if (!this.observers.delete(observer)) {
      return;
    }
    if (this.observers.size === 0) {
      this.inFlight.clear();
      if (this.isHooked) {
        this.isHooked = false;
        removeNetworkRequestListener(this);
        this.notifyActive(false);
      }
    }
  }

  private notifyActive(active: boolean): void {
    const handler = this.onActiveChange;
    if (handler !== null) {
      try {
        handler(active);
      } catch {
        // Ignore event delivery issues during module teardown.
      }
    }
  }

  public onRequestStarted(event: ExpoNetworkRequestStarted): void {
    this.handleStarted(event);
  }

  public onRequestCompleted(event: ExpoNetworkRequestCompleted): void {
    this.handleCompleted(event);
  }

  public handleStarted(event: ExpoNetworkRequestStarted): void {
    if (this.observers.size === 0) {
      return;
    }
    const cleanUrl = sanitizeObservedUrl(event.url);
    const upperMethod = event.method.toUpperCase();
    const matched: ExpoNetworkRequestObserver[] = [];
    this.observers.forEach((observer: ExpoNetworkRequestObserver) => {
      if (observer.matches(cleanUrl, upperMethod)) {
        matched.push(observer);
      }
    });
    if (matched.length === 0) {
      return;
    }
    this.inFlight.set(event.id, matched);
    const payload = new RequestStartedPayload(
      event.id,
      cleanUrl,
      upperMethod,
      isoUtcSeconds(event.startedAtMs)
    );
    for (let i = 0; i < matched.length; i++) {
      matched[i].emitStarted(payload);
    }
  }

  public handleCompleted(event: ExpoNetworkRequestCompleted): void {
    const recipients = this.inFlight.get(event.id);
    this.inFlight.delete(event.id);
    if (recipients === undefined || recipients.length === 0) {
      return;
    }
    const cleanUrl = sanitizeObservedUrl(event.url);
    const upperMethod = event.method.toUpperCase();
    const redirects: ObservedRedirectPayload[] = [];
    for (let i = 0; i < event.redirects.length; i++) {
      const hop: ExpoNetworkRedirect = event.redirects[i];
      redirects.push(
        new ObservedRedirectPayload(
          sanitizeObservedUrl(hop.fromUrl),
          sanitizeObservedUrl(hop.toUrl),
          hop.statusCode
        )
      );
    }
    const payload = new RequestCompletedPayload(
      event.id,
      cleanUrl,
      upperMethod,
      event.statusCode,
      event.networkProtocol,
      event.requestBytesSent,
      event.responseBytesReceived,
      event.errorDescription,
      isoUtcSeconds(event.startedAtMs),
      isoUtcSeconds(event.completedAtMs),
      event.totalDuration >= 0 ? event.totalDuration : 0,
      redirects
    );
    for (let i = 0; i < recipients.length; i++) {
      const observer = recipients[i];
      if (this.observers.has(observer)) {
        observer.emitCompleted(payload);
      }
    }
  }
}
