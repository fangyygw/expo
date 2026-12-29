import { SharedObject } from 'expo';

import type {
  NetworkRequestCompletedEvent,
  NetworkRequestFilter,
  NetworkRequestObserverEvents,
  NetworkRequestStartedEvent,
} from './types';

// Both whatwg-fetch and explicit XHR use this RNOH hook.
// Observe the request ID callback instead of replacing the DevTools interceptor,
// which also receives headers and chunks of response data.
interface RNOHRequest extends XMLHttpRequest {
  _url: string | null;
  _method: string | null;
  __didCreateRequest(id: number): void;
}

interface NativeNetworkModule {
  NetworkRequestObserver?: typeof NetworkRequestObserver & {
    prototype: {
      addListener?: (eventName: string, listener: (...args: any[]) => void) => { remove?: () => void };
      removeListener?: (eventName: string, listener: (...args: any[]) => void) => void;
      removeAllListeners?: (eventName?: string) => void;
      release?: () => void;
    };
  };
  addListener?: (eventName: string, listener: (event: { active?: boolean }) => void) => {
    remove?: () => void;
  };
  __hasActiveNetworkObservers?: () => boolean;
  __reportXhrRequestStarted?: (id: string, url: string, method: string, startedAtMs: number) => void;
  __reportXhrRequestCompleted?: (
    id: string,
    url: string,
    method: string,
    statusCode: number | null,
    errorDescription: string | null,
    startedAtMs: number,
    completedAtMs: number,
    totalDuration: number
  ) => void;
}

type Pending = {
  detach(): void;
};

const terminalEvents = ['load', 'error', 'timeout', 'abort'] as const;
const attachedModules = new WeakSet<object>();
let nextRequest = 0;
let activeUninstall: (() => void) | undefined;
let activeBridgeModule: NativeNetworkModule | null = null;
const pendingXhr = new Set<Pending>();

function sanitizeUrlWithoutCredentials(rawUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  return parsed.protocol + '//' + parsed.host + parsed.pathname + parsed.search + parsed.hash;
}

function trackXhr(xhr: RNOHRequest, nativeModule: NativeNetworkModule) {
  if (!xhr._url || !nativeModule.__hasActiveNetworkObservers?.()) {
    return;
  }
  const cleanUrl = sanitizeUrlWithoutCredentials(xhr._url);
  if (!cleanUrl) {
    return;
  }
  const method = (xhr._method || 'GET').toUpperCase();
  const startedMs = Date.now();
  const id = 'xhr-' + String(++nextRequest);
  nativeModule.__reportXhrRequestStarted?.(id, cleanUrl, method, startedMs);

  const active: Pending = {
    detach() {
      pendingXhr.delete(active);
      for (const name of terminalEvents) {
        xhr.removeEventListener(name, finish);
      }
    },
  };
  function finish({ type }: Event) {
    if (!pendingXhr.has(active)) {
      return;
    }
    active.detach();
    const completedMs = Date.now();
    const statusCode = xhr.status > 0 ? xhr.status : null;
    const errorDescription = type === 'load' ? null : 'Network request ' + type;
    const totalDuration = Math.max(0, completedMs - startedMs) / 1000;
    nativeModule.__reportXhrRequestCompleted?.(
      id,
      cleanUrl,
      method,
      statusCode,
      errorDescription,
      startedMs,
      completedMs,
      totalDuration
    );
  }
  pendingXhr.add(active);
  try {
    for (const name of terminalEvents) {
      xhr.addEventListener(name, finish);
    }
  } catch (error) {
    active.detach();
    throw error;
  }
}

function installXhr(nativeModule: NativeNetworkModule) {
  activeBridgeModule = nativeModule;
  if (activeUninstall) {
    return;
  }
  const prototype = globalThis.XMLHttpRequest?.prototype as RNOHRequest | undefined;
  if (typeof prototype?.__didCreateRequest !== 'function') {
    return;
  }
  const original = prototype.__didCreateRequest;
  function onRequest(this: RNOHRequest, id: number) {
    original.call(this, id);
    if (activeUninstall !== restore || !activeBridgeModule) {
      return;
    }
    try {
      trackXhr(this, activeBridgeModule);
    } catch {
      // A malformed URL or unsupported event target must never break networking.
    }
  }
  function restore() {
    if (prototype && prototype.__didCreateRequest === onRequest) {
      prototype.__didCreateRequest = original;
    }
  }
  prototype.__didCreateRequest = onRequest;
  activeUninstall = restore;
}

function uninstallXhr() {
  for (const item of Array.from(pendingXhr)) {
    item.detach();
  }
  if (activeUninstall) {
    activeUninstall();
    activeUninstall = undefined;
  }
  activeBridgeModule = null;
}

export function attachXhrBridge(nativeModule: NativeNetworkModule): void {
  if (!nativeModule || typeof nativeModule !== 'object') {
    return;
  }
  if (attachedModules.has(nativeModule)) {
    return;
  }
  const ObserverClass = nativeModule.NetworkRequestObserver;
  const proto = ObserverClass?.prototype;
  if (!proto || typeof proto.addListener !== 'function') {
    return;
  }
  attachedModules.add(nativeModule);

  const syncXhrHook = () => {
    let active = false;
    try {
      active = Boolean(nativeModule.__hasActiveNetworkObservers?.());
    } catch {
      active = false;
    }
    if (active) {
      installXhr(nativeModule);
    } else {
      uninstallXhr();
    }
  };

  if (typeof nativeModule.addListener === 'function') {
    try {
      nativeModule.addListener('__networkObserversChanged', (event) => {
        if (event?.active) {
          installXhr(nativeModule);
        } else {
          uninstallXhr();
        }
      });
    } catch {
      // Fallback safely if the host mock does not expose module event subscriptions.
    }
  }

  const origAddListener = proto.addListener;
  proto.addListener = function (eventName: string, listener: (...args: any[]) => void) {
    const subscription = origAddListener.call(this, eventName, listener);
    if (eventName === 'requestStarted' || eventName === 'requestCompleted') {
      syncXhrHook();
    }
    if (subscription && typeof subscription.remove === 'function') {
      const origRemove = subscription.remove.bind(subscription);
      subscription.remove = () => {
        const result = origRemove();
        syncXhrHook();
        return result;
      };
    }
    return subscription;
  };

  if (typeof proto.removeListener === 'function') {
    const origRemoveListener = proto.removeListener;
    proto.removeListener = function (eventName: string, listener: (...args: any[]) => void) {
      const result = origRemoveListener.call(this, eventName, listener);
      if (eventName === 'requestStarted' || eventName === 'requestCompleted') {
        syncXhrHook();
      }
      return result;
    };
  }

  if (typeof proto.removeAllListeners === 'function') {
    const origRemoveAllListeners = proto.removeAllListeners;
    proto.removeAllListeners = function (eventName?: string) {
      const result = origRemoveAllListeners.call(this, eventName);
      syncXhrHook();
      return result;
    };
  }

  if (typeof proto.release === 'function') {
    const origRelease = proto.release;
    proto.release = function () {
      const result = origRelease.call(this);
      syncXhrHook();
      return result;
    };
  }
}

type Registration = {
  target: { deref(): NetworkRequestObserver | undefined };
  hosts?: Set<string>;
  methods?: Set<string>;
};

type FallbackPending = {
  recipients: Set<number>;
  detach(): void;
};

const fallbackObservers = new Map<number, Registration>();
const fallbackPending = new Set<FallbackPending>();
let nextFallbackObserver = 0;
let nextFallbackRequest = 0;
let fallbackUninstall: (() => void) | undefined;

function unregisterFallback(id: number) {
  if (!fallbackObservers.delete(id)) {
    return;
  }
  for (const active of fallbackPending) {
    active.recipients.delete(id);
    if (!active.recipients.size) {
      active.detach();
    }
  }
  if (!fallbackObservers.size) {
    fallbackUninstall?.();
    fallbackUninstall = undefined;
  }
}

const finalizers =
  typeof FinalizationRegistry === 'function' && typeof WeakRef === 'function'
    ? new FinalizationRegistry<number>(unregisterFallback)
    : null;

function stamp(ms: number) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function trackFallback(xhr: RNOHRequest) {
  if (!xhr._url || !fallbackObservers.size) {
    return;
  }
  const cleanUrl = sanitizeUrlWithoutCredentials(xhr._url);
  if (!cleanUrl) {
    return;
  }
  const parsed = new URL(cleanUrl);
  const method = (xhr._method || 'GET').toUpperCase();
  const host = parsed.hostname.toLowerCase();
  const recipients = new Set<number>();
  for (const [id, filter] of fallbackObservers) {
    if (filter.hosts && !filter.hosts.has(host)) {
      continue;
    }
    if (filter.methods && !filter.methods.has(method)) {
      continue;
    }
    recipients.add(id);
  }
  if (!recipients.size) {
    return;
  }
  const started = Date.now();
  const event: NetworkRequestStartedEvent = {
    id: String(++nextFallbackRequest),
    url: cleanUrl,
    method,
    startedAt: stamp(started),
  };
  const active: FallbackPending = {
    recipients,
    detach() {
      fallbackPending.delete(active);
      for (const name of terminalEvents) {
        xhr.removeEventListener(name, finish);
      }
    },
  };
  function finish({ type }: Event) {
    if (!fallbackPending.has(active)) {
      return;
    }
    active.detach();
    const completed = Date.now();
    const result: NetworkRequestCompletedEvent = {
      ...event,
      statusCode: xhr.status > 0 ? xhr.status : null,
      completedAt: stamp(completed),
      totalDuration: Math.max(0, completed - started) / 1000,
      errorDescription: type === 'load' ? null : 'Network request ' + type,
      networkProtocol: null,
      requestBytesSent: null,
      responseBytesReceived: null,
      redirects: [],
    };
    for (const id of recipients) {
      fallbackObservers
        .get(id)
        ?.target.deref()
        ?.emit('requestCompleted', { ...result, redirects: [] });
    }
  }
  fallbackPending.add(active);
  try {
    for (const name of terminalEvents) {
      xhr.addEventListener(name, finish);
    }
  } catch (error) {
    active.detach();
    throw error;
  }
  for (const id of recipients) {
    fallbackObservers
      .get(id)
      ?.target.deref()
      ?.emit('requestStarted', { ...event });
  }
}

function installFallback() {
  const prototype = globalThis.XMLHttpRequest?.prototype as RNOHRequest | undefined;
  if (typeof prototype?.__didCreateRequest !== 'function') {
    return;
  }
  const original = prototype.__didCreateRequest;
  function onRequest(this: RNOHRequest, id: number) {
    original.call(this, id);
    if (fallbackUninstall !== restore) {
      return;
    }
    try {
      trackFallback(this);
    } catch {
      // Never break networking.
    }
  }
  function restore() {
    if (prototype && prototype.__didCreateRequest === onRequest) {
      prototype.__didCreateRequest = original;
    }
  }
  prototype.__didCreateRequest = onRequest;
  fallbackUninstall = restore;
}

function normalized(filter: NetworkRequestFilter | null) {
  return {
    hosts: filter?.hosts ? new Set(filter.hosts.map((host) => host.toLowerCase())) : undefined,
    methods: filter?.methods
      ? new Set(filter.methods.map((method) => method.toUpperCase()))
      : undefined,
  };
}

// Fallback JS implementation kept only for non-native mock harnesses lacking the native class.
export class NetworkRequestObserver extends SharedObject<NetworkRequestObserverEvents> {
  private registration?: number;
  private filter: ReturnType<typeof normalized>;

  constructor(filter: NetworkRequestFilter | null = null) {
    super();
    this.filter = normalized(filter);
  }

  setFilter(filter: NetworkRequestFilter | null) {
    this.filter = normalized(filter);
    const active = this.registration && fallbackObservers.get(this.registration);
    if (active) {
      Object.assign(active, this.filter);
    }
  }

  override startObserving() {
    if (this.registration !== undefined) {
      return;
    }
    if (!fallbackUninstall) {
      installFallback();
    }
    this.registration = ++nextFallbackObserver;
    const target = finalizers ? new WeakRef(this) : { deref: () => this };
    fallbackObservers.set(this.registration, { target, ...this.filter });
    finalizers?.register(this, this.registration, this);
  }

  override stopObserving() {
    if (this.listenerCount('requestStarted') || this.listenerCount('requestCompleted')) {
      return;
    }
    if (this.registration !== undefined) {
      unregisterFallback(this.registration);
      finalizers?.unregister(this);
      this.registration = undefined;
    }
  }

  override release() {
    this.removeAllListeners('requestStarted');
    this.removeAllListeners('requestCompleted');
    this.stopObserving();
    super.release();
  }
}
