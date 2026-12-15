import { SharedObject } from 'expo';

import type {
  NetworkRequestCompletedEvent,
  NetworkRequestFilter,
  NetworkRequestObserverEvents,
  NetworkRequestStartedEvent,
} from './types';

// Both whatwg-fetch (including expo/fetch) and explicit XHR use this RNOH hook.
// Observe the request ID callback instead of replacing the DevTools interceptor,
// which also receives headers and chunks of response data.
interface RNOHRequest extends XMLHttpRequest {
  _url: string | null;
  _method: string | null;
  __didCreateRequest(id: number): void;
}

type Registration = {
  target: { deref(): NetworkRequestObserver | undefined };
  hosts?: Set<string>;
  methods?: Set<string>;
};
type Pending = {
  recipients: Set<number>;
  detach(): void;
};

const observers = new Map<number, Registration>();
const pending = new Set<Pending>();
const terminalEvents = ['load', 'error', 'timeout', 'abort'] as const;
let nextObserver = 0;
let nextRequest = 0;
let uninstall: (() => void) | undefined;

function unregister(id: number) {
  if (!observers.delete(id)) return;
  for (const active of pending) {
    active.recipients.delete(id);
    if (!active.recipients.size) active.detach();
  }
  if (!observers.size) {
    uninstall?.();
    uninstall = undefined;
  }
}

const finalizers =
  typeof FinalizationRegistry === 'function' && typeof WeakRef === 'function'
    ? new FinalizationRegistry<number>(unregister)
    : null;

function stamp(ms: number) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function track(xhr: RNOHRequest) {
  if (!xhr._url || !observers.size) return;
  const url = new URL(xhr._url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  const method = (xhr._method || 'GET').toUpperCase();
  const host = url.hostname.toLowerCase();
  const recipients = new Set<number>();
  for (const [id, filter] of observers) {
    if (filter.hosts && !filter.hosts.has(host)) continue;
    if (filter.methods && !filter.methods.has(method)) continue;
    recipients.add(id);
  }
  if (!recipients.size) return;
  const started = Date.now();
  const event: NetworkRequestStartedEvent = {
    id: String(++nextRequest),
    // Do not retain userinfo, paths, query strings, or fragments in metrics.
    url: url.protocol + '//' + url.host,
    method,
    startedAt: stamp(started),
  };
  observeCompletion(xhr, recipients, event, started);
  for (const id of recipients) {
    observers
      .get(id)
      ?.target.deref()
      ?.emit('requestStarted', { ...event });
  }
}

function observeCompletion(
  xhr: RNOHRequest,
  recipients: Set<number>,
  event: NetworkRequestStartedEvent,
  started: number
) {
  const active: Pending = {
    recipients,
    detach() {
      pending.delete(active);
      for (const name of terminalEvents) xhr.removeEventListener(name, finish);
    },
  };
  function finish({ type }: Event) {
    if (!pending.has(active)) return;
    active.detach();
    const completed = Date.now();
    const result: NetworkRequestCompletedEvent = {
      ...event,
      statusCode: xhr.status > 0 ? xhr.status : null,
      completedAt: stamp(completed),
      totalDuration: Math.max(0, completed - started) / 1000,
      errorDescription: type === 'load' ? null : 'Network request ' + type,
      // XHR exposes neither wire byte counts nor the protocol/redirect chain.
      networkProtocol: null,
      requestBytesSent: null,
      responseBytesReceived: null,
      redirects: [],
    };
    for (const id of recipients) {
      observers
        .get(id)
        ?.target.deref()
        ?.emit('requestCompleted', { ...result, redirects: [] });
    }
  }
  pending.add(active);
  try {
    for (const name of terminalEvents) xhr.addEventListener(name, finish);
  } catch (error) {
    active.detach();
    throw error;
  }
}

function install() {
  const prototype = globalThis.XMLHttpRequest?.prototype as RNOHRequest | undefined;
  if (typeof prototype?.__didCreateRequest !== 'function') return;
  const original = prototype.__didCreateRequest;
  function onRequest(this: RNOHRequest, id: number) {
    original.call(this, id);
    if (uninstall !== restore) return;
    try {
      track(this);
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
  uninstall = restore;
}

function normalized(filter: NetworkRequestFilter | null) {
  return {
    hosts: filter?.hosts ? new Set(filter.hosts.map((host) => host.toLowerCase())) : undefined,
    methods: filter?.methods
      ? new Set(filter.methods.map((method) => method.toUpperCase()))
      : undefined,
  };
}

export class NetworkRequestObserver extends SharedObject<NetworkRequestObserverEvents> {
  private registration?: number;
  private filter: ReturnType<typeof normalized>;

  constructor(filter: NetworkRequestFilter | null = null) {
    super();
    this.filter = normalized(filter);
  }

  setFilter(filter: NetworkRequestFilter | null) {
    this.filter = normalized(filter);
    const active = this.registration && observers.get(this.registration);
    if (active) Object.assign(active, this.filter);
  }

  // SharedObject invokes these hooks on the first and last listener per event.
  // An uncommitted React render must not install a global network observer.
  override startObserving() {
    if (this.registration !== undefined) return;
    if (!uninstall) install();
    this.registration = ++nextObserver;
    const target = finalizers ? new WeakRef(this) : { deref: () => this };
    observers.set(this.registration, { target, ...this.filter });
    finalizers?.register(this, this.registration, this);
  }

  override stopObserving() {
    if (this.listenerCount('requestStarted') || this.listenerCount('requestCompleted')) return;
    if (this.registration !== undefined) {
      unregister(this.registration);
      finalizers?.unregister(this);
      this.registration = undefined;
    }
  }

  override release() {
    // This JS-only object owns no native handle. Tear down the registration,
    // allowing React Strict Mode to replay the effects with fresh listeners.
    this.removeAllListeners('requestStarted');
    this.removeAllListeners('requestCompleted');
    this.stopObserving();
    super.release();
  }
}
