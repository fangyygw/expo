const sdk = require('../../../../../tools/harmony/companion/test-paths.cjs');
// Exercise the Harmony entry, native-shaped NetworkRequestObserver bridge, SharedObject
// and React hooks with RNOH-style lifecycle events. No transport, real URL, or socket is involved.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { getEventListeners } = require('node:events');
const { readFileSync } = require('node:fs');
const { compileFunction } = require('node:vm');
const ts = require('typescript');
const React = sdk.fromApp('react');

function load(file, imports = {}) {
  const filename = sdk.file(path.posix.normalize('expo-app-metrics/src/__tests__/' + file));
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const result = {};
  compileFunction(outputText, ['require', 'exports'], { filename })((key) => {
    assert.ok(key in imports, 'Missing import ' + key);
    return imports[key];
  }, result);
  return result;
}

function createNativeMock(SharedObjectBase) {
  const observers = new Set();
  const inFlight = new Map();
  const moduleListeners = new Set();
  const emitActive = () => {
    const active = observers.size > 0;
    for (const listener of moduleListeners) {
      listener({ active });
    }
  };
  const isoSec = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const parseFilter = (raw) => {
    if (!raw || typeof raw !== 'object') return null;
    return {
      hosts: Array.isArray(raw.hosts) ? new Set(raw.hosts.map((h) => h.toLowerCase())) : null,
      methods: Array.isArray(raw.methods) ? new Set(raw.methods.map((m) => m.toUpperCase())) : null,
    };
  };
  const matches = (filter, url, method) => {
    if (!filter) return true;
    const host = new URL(url).hostname.toLowerCase();
    if (filter.hosts && !filter.hosts.has(host)) return false;
    if (filter.methods && !filter.methods.has(method.toUpperCase())) return false;
    return true;
  };

  class NativeNetworkRequestObserver extends SharedObjectBase {
    constructor(filter = null) {
      super();
      this._filter = parseFilter(filter);
    }
    setFilter(filter) {
      this._filter = parseFilter(filter);
    }
    startObserving() {
      const wasEmpty = observers.size === 0;
      observers.add(this);
      if (wasEmpty) emitActive();
    }
    stopObserving() {
      if (this.listenerCount('requestStarted') || this.listenerCount('requestCompleted')) return;
      if (observers.delete(this) && observers.size === 0) {
        inFlight.clear();
        emitActive();
      }
    }
    release() {
      this.removeAllListeners('requestStarted');
      this.removeAllListeners('requestCompleted');
      if (observers.delete(this) && observers.size === 0) {
        inFlight.clear();
        emitActive();
      }
      super.release();
    }
  }

  return {
    NetworkRequestObserver: NativeNetworkRequestObserver,
    addListener(eventName, listener) {
      if (eventName === '__networkObserversChanged') {
        moduleListeners.add(listener);
        return { remove: () => moduleListeners.delete(listener) };
      }
      return { remove: () => {} };
    },
    __hasActiveNetworkObservers() {
      return observers.size > 0;
    },
    __reportXhrRequestStarted(id, url, method, startedAtMs) {
      const matched = [];
      for (const observer of observers) {
        if (matches(observer._filter, url, method)) matched.push(observer);
      }
      if (!matched.length) return;
      inFlight.set(id, matched);
      const payload = { id, url, method: method.toUpperCase(), startedAt: isoSec(startedAtMs) };
      for (const observer of matched) observer.emit('requestStarted', { ...payload });
    },
    __reportXhrRequestCompleted(
      id,
      url,
      method,
      statusCode,
      errorDescription,
      startedAtMs,
      completedAtMs,
      totalDuration
    ) {
      const matched = inFlight.get(id);
      inFlight.delete(id);
      if (!matched) return;
      const payload = {
        id,
        url,
        method: method.toUpperCase(),
        statusCode,
        networkProtocol: null,
        requestBytesSent: null,
        responseBytesReceived: null,
        errorDescription,
        startedAt: isoSec(startedAtMs),
        completedAt: isoSec(completedAtMs),
        totalDuration,
        redirects: [],
      };
      for (const observer of matched) {
        if (observers.has(observer)) observer.emit('requestCompleted', { ...payload, redirects: [] });
      }
    },
  };
}

function setup(t, { withNativeClass = true } = {}) {
  const initial = Object.getOwnPropertyDescriptor(globalThis, 'XMLHttpRequest');
  let forbiddenReads = 0;
  class Request extends EventTarget {
    constructor(url = 'https://test.invalid', method = 'GET') {
      super();
      this._url = url;
      this._method = method;
      this.status = 0;
      for (const prop of ['_headers', '_response', 'response', 'responseText', 'responseHeaders']) {
        Object.defineProperty(this, prop, {
          get() {
            forbiddenReads++;
            throw Error('sensitive data');
          },
        });
      }
    }
    __didCreateRequest(id) {
      this.requestId = id;
    }
    finish(type, status = 0) {
      this.status = status;
      this.dispatchEvent(new Event(type));
    }
  }
  const original = Request.prototype.__didCreateRequest;
  globalThis.XMLHttpRequest = Request;
  t.after(() => {
    if (initial) Object.defineProperty(globalThis, 'XMLHttpRequest', initial);
    else delete globalThis.XMLHttpRequest;
    assert.equal(forbiddenReads, 0);
  });
  const core = load('../../../expo-modules-core/src/polyfill/CoreModule.ts');
  const lifecycle = load(
    '../../../expo-modules-core/src/hooks/useReleasingSharedObjectWithLifecycle.ts',
    { react: React }
  );
  const hooks = load('../../../expo-modules-core/src/hooks/useReleasingSharedObject.ts', {
    './useReleasingSharedObjectWithLifecycle': lifecycle,
  });
  const nativeModule = withNativeClass
    ? createNativeMock(core.SharedObject)
    : { sessionId: 'test', startDate: new Date().toISOString() };
  const expo = {
    EventEmitter: core.EventEmitter,
    SharedObject: core.SharedObject,
    SharedRef: core.SharedRef,
    ...load('../../../expo/src/hooks/useEvent.ts', { react: React }),
    requireNativeModule: () => nativeModule,
  };
  const observer = load('../NetworkRequestObserver.harmony.ts', { expo });
  const module = load('../module.harmony.ts', {
    './NetworkRequestObserver.harmony': observer,
    expo,
  });
  const types = load('../types.harmony.ts', { './module.harmony': module });
  const hook = load('../useNetworkRequestObserver.ts', {
    expo,
    react: React,
    'expo-modules-core': hooks,
    './module': module,
  });
  const api = load('../index.ts', {
    './module': module,
    './installErrorHandler': { installErrorHandler() {} },
    './AppMetricsRoot': {},
    './AppMetricsErrorBoundary': {},
    './types': types,
    './useNetworkRequestObserver': hook,
  });
  assert.equal(api.default.NetworkRequestObserver, api.NetworkRequestObserver);
  if (withNativeClass) {
    assert.equal(api.NetworkRequestObserver, nativeModule.NetworkRequestObserver);
  }
  return { Request, original, ...api };
}

test('native XHR bridge preserves full path/query while stripping credentials and surviving filter updates', (t) => {
  const { Request, original, NetworkRequestObserver } = setup(t, { withNativeClass: true });
  const filter = { hosts: ['TEST.invalid'], methods: ['PoSt'] };
  const observer = new NetworkRequestObserver(filter);
  assert.equal(Request.prototype.__didCreateRequest, original);
  const starts = [];
  const finishes = [];
  observer.addListener('requestStarted', (e) => starts.push(e));
  observer.addListener('requestCompleted', (e) => finishes.push(e));
  filter.hosts.length = 0;
  new Request('https://sub.test.invalid/a', 'POST').__didCreateRequest(1);
  new Request('https://test.invalid/b', 'GET').__didCreateRequest(2);
  new Request('bad URL', 'POST').__didCreateRequest(3);
  const request = new Request(
    'https://user:pass@test.invalid:8443/private?foo=bar#frag',
    'post'
  );
  request.__didCreateRequest(4);
  assert.equal(request.requestId, 4);
  assert.equal(starts.length, 1);
  assert.equal(starts[0].url, 'https://test.invalid:8443/private?foo=bar#frag');
  assert.equal(starts[0].method, 'POST');
  assert.match(starts[0].startedAt, /T\d\d:\d\d:\d\dZ$/);
  observer.setFilter({ methods: [] });
  new Request('https://test.invalid/c', 'POST').__didCreateRequest(5);
  request.finish('load', 404);
  request.finish('error');
  assert.equal(starts.length, 1);
  assert.equal(finishes.length, 1);
  assert.deepEqual(finishes[0], {
    ...starts[0],
    statusCode: 404,
    completedAt: finishes[0].completedAt,
    totalDuration: finishes[0].totalDuration,
    errorDescription: null,
    networkProtocol: null,
    requestBytesSent: null,
    responseBytesReceived: null,
    redirects: [],
  });
  assert.ok(finishes[0].totalDuration >= 0);
  observer.release();
  assert.equal(Request.prototype.__didCreateRequest, original);
});

test('independent observers, abort, failure, timeout and empty host allowlist', (t) => {
  const { Request, NetworkRequestObserver } = setup(t, { withNativeClass: true });
  const a = new NetworkRequestObserver({ hosts: [] });
  const b = new NetworkRequestObserver();
  const first = [];
  const second = [];
  a.addListener('requestCompleted', (e) => first.push(e));
  const sub = b.addListener('requestCompleted', (e) => second.push(e));
  for (const [i, name] of ['abort', 'error', 'timeout'].entries()) {
    const req = new Request();
    req.__didCreateRequest(i);
    a.setFilter(null);
    req.finish(name);
  }
  assert.equal(first.length, 2);
  assert.equal(second.length, 3);
  assert.equal(first[0].id, second[1].id);
  assert.equal(new Set(second.map((e) => e.id)).size, 3);
  for (const e of second) {
    assert.equal(e.statusCode, null);
    assert.match(e.errorDescription, /abort|error|timeout/);
  }
  const req = new Request();
  req.__didCreateRequest(99);
  a.release();
  a.release();
  assert.equal(getEventListeners(req, 'load').length, 1);
  sub.remove();
  for (const type of ['load', 'error', 'abort', 'timeout']) {
    assert.equal(getEventListeners(req, type).length, 0);
  }
  req.finish('load', 200);
  assert.equal(second.length, 3);
  b.release();
});

test('last release leaves instrumentation installed later by another tool intact', (t) => {
  const { Request, NetworkRequestObserver } = setup(t, { withNativeClass: true });
  const a = new NetworkRequestObserver();
  a.addListener('requestStarted', () => {});
  const first = Request.prototype.__didCreateRequest;
  function later(id) {
    first.call(this, id);
  }
  Request.prototype.__didCreateRequest = later;
  a.release();
  assert.equal(Request.prototype.__didCreateRequest, later);
  const b = new NetworkRequestObserver();
  let count = 0;
  b.addListener('requestStarted', () => count++);
  new Request().__didCreateRequest(8);
  assert.equal(count, 1);
  b.release();
  assert.equal(Request.prototype.__didCreateRequest, later);
});

test('the public hook updates filters and callbacks without replacing its observer and cleans up on unmount', async (t) => {
  const { Request, original, useNetworkRequestObserver, NetworkRequestObserver } = setup(t, {
    withNativeClass: true,
  });
  const Renderer = sdk.renderer;
  const oldAct = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  t.after(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = oldAct;
  });
  let current;
  let root;
  const events = [];
  function Probe({ method }) {
    current = useNetworkRequestObserver({
      filter: { methods: [method] },
      onStarted: (e) => events.push(method + ' ' + e.method),
      onCompleted: (e) => events.push(e.statusCode),
    });
    return null;
  }
  const render = (method) =>
    React.createElement(React.StrictMode, null, React.createElement(Probe, { method }));
  await Renderer.act(async () => {
    root = Renderer.create(render('GET'));
  });
  const first = current;
  assert.ok(first instanceof NetworkRequestObserver);
  const req = new Request();
  req.__didCreateRequest(1);
  req.finish('load', 201);
  await Renderer.act(async () => {
    root.update(render('POST'));
  });
  assert.equal(current, first);
  new Request().__didCreateRequest(2);
  const post = new Request('https://test.invalid', 'POST');
  post.__didCreateRequest(3);
  await Renderer.act(async () => {
    root.unmount();
  });
  post.finish('load', 202);
  assert.deepEqual(events, ['GET GET', 201, 'POST POST']);
  assert.equal(Request.prototype.__didCreateRequest, original);
  assert.equal(first.listenerCount('requestCompleted'), 0);
});

test('fallback JS observer still works when native class is absent', (t) => {
  const { Request, original, NetworkRequestObserver } = setup(t, { withNativeClass: false });
  const observer = new NetworkRequestObserver({ hosts: ['fallback.invalid'], methods: ['GET'] });
  const starts = [];
  observer.addListener('requestStarted', (e) => starts.push(e));
  new Request('https://user:secret@fallback.invalid/path?a=1', 'GET').__didCreateRequest(7);
  assert.equal(starts.length, 1);
  assert.equal(starts[0].url, 'https://fallback.invalid/path?a=1');
  observer.release();
  assert.equal(Request.prototype.__didCreateRequest, original);
});
