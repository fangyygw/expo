const sdk=require('../../../../../tools/harmony/companion/test-paths.cjs');
// Run with node --test. Use the built SDK entries; the only browser implementation
// is a local event source. No discovery fetch, provider account, or device is used.
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

const start = 'https://example.invalid/start';
const target = 'demo://callback';

test('both npm entries and their provider subpaths resolve declared runtime dependencies', () => {
  for (const name of ['expo-auth-session', 'expo-web-browser']) {
    const root = sdk.modules[name].source;
    const pkg = require(path.join(root, 'package.json'));
    const dependencies = { ...pkg.dependencies, ...pkg.peerDependencies };
    const expo=require(path.join(sdk.modules.expo.source,'package.json'));
    const queue = new Set([require.resolve(root)]);
    if (name === 'expo-auth-session') {
      for (const provider of ['google', 'facebook']) {
        queue.add(require.resolve(path.join(root, 'providers', provider)));
      }
    }
    for (const file of queue) {
      const { importedFiles } = ts.preProcessFile(fs.readFileSync(file, 'utf8'), true, true);
      for (const { fileName } of importedFiles) {
        const resolved = require.resolve(fileName, { paths: [path.dirname(file)] });
        if (fileName.startsWith('.')) queue.add(resolved);
        else if (fileName === 'expo-modules-core') {
          // This module is supplied by Expo in the host app. Verify its real
          // installed identity and version for each imported subpath.
          assert.ok(expo.dependencies[fileName]);
          const coreFile = require.resolve(fileName+'/package.json',{paths:[path.dirname(file)]});
          const core = require(coreFile);
          assert.equal(core.name,fileName);
          assert.equal(core.version,sdk.modules[fileName].version);
        }
        else assert.ok(dependencies[fileName], name + ' must declare ' + fileName);
      }
    }
  }
});

function setup({
  os = 'harmony',
  expoLinking = true,
  open = async () => ({ type: 'opened' }),
} = {}) {
  const bus = new EventEmitter();
  const timers = new Set();
  const observed = new Set();
  const subscribe = (name, listener) => {
    bus.on(name, listener);
    return { remove: () => bus.off(name, listener) };
  };
  const modules = {
    react: sdk.fromApp('react'),
    invariant: require(require.resolve('invariant',{paths:[sdk.modules['expo-auth-session'].source,sdk.fromApp.resolve('react-native')]})),
    'react-native': {
      Platform: { OS: os, select: (choices) => choices[os] ?? choices.default },
      AppState: { currentState: null, addEventListener: subscribe },
      Linking: { addEventListener: subscribe },
      processColor: (value) => value,
    },
    'expo-constants': {
      __esModule: true,
      default: { executionEnvironment: 'bare', expoConfig: { scheme: 'demo' } },
      ExecutionEnvironment: { Bare: 'bare', Standalone: 'standalone', StoreClient: 'storeClient' },
    },
    'expo-crypto': {},
  };
  const loaded = new Map();
  function load(file) {
    file=sdk.resolveOverlay(file);
    if (loaded.has(file)) return loaded.get(file);
    const exports = {};
    loaded.set(file, exports);
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    const dependency = (name) => {
      if (name.startsWith('.')) {
        const base = path.resolve(path.dirname(file), name);
        return load(base + (file.endsWith('.ts') ? '.ts' : '.js'));
      }
      assert.ok(name in modules, 'unexpected SDK import ' + name);
      return modules[name];
    };
    compileFunction(js, ['exports', 'require', '__DEV__', 'fetch', 'setTimeout', 'clearTimeout'], {
      filename: file,
    })(
      exports,
      dependency,
      false,
      () => assert.fail('network request'),
      (callback) => {
        timers.add(callback);
        return callback;
      },
      (callback) => timers.delete(callback)
    );
    return exports;
  }
  const core = path.join(sdk.modules['expo-modules-core'].source,'src');
  const { NativeModule } = load(path.join(core, 'polyfill/CoreModule.ts'));
  class MockLinkingModule extends NativeModule {
    #sub = null;
    startObserving(event) {
      if (event !== 'onURLReceived') return;
      observed.add(event);
      this.#sub = subscribe('expo:ExpoLinking:onURLReceived', (payload) =>
        this.emit('onURLReceived', payload)
      );
    }
    stopObserving(event) {
      if (event !== 'onURLReceived') return;
      observed.delete(event);
      this.#sub?.remove();
      this.#sub = null;
    }
  }
  const linking = expoLinking ? new MockLinkingModule() : null;
  const browser = { openBrowserAsync: (url, options) => open(bus, url, options) };
  modules['expo-modules-core'] = {
    Platform: modules['react-native'].Platform,
    ...load(path.join(core, 'errors/CodedError.ts')),
    requireNativeModule(name) {
      assert.equal(name, 'ExpoWebBrowser');
      return browser;
    },
    requireOptionalNativeModule(name) {
      assert.equal(name, 'ExpoLinking');
      return linking;
    },
  };
  const linkingDir = path.dirname(sdk.fromApp.resolve('expo-linking'));
  modules['expo-linking'] = {
    ...load(path.join(linkingDir, 'createURL.js')),
    ...load(path.join(linkingDir, 'Schemes.js')),
  };
  const web = (modules['expo-web-browser'] = load(sdk.fromApp.resolve('expo-web-browser')));
  const auth = load(sdk.fromApp.resolve('expo-auth-session'));
  return {
    auth,
    web,
    browser,
    bus,
    timers,
    flushTimers() {
      for (const callback of [...timers]) {
        timers.delete(callback);
        callback();
      }
    },
    clean() {
      assert.deepEqual(bus.eventNames(), []);
      assert.equal(timers.size, 0);
      assert.equal(observed.size, 0);
    },
  };
}

test('custom schemes use the SDK 57 app configuration and a redirect can arrive during openLink', async () => {
  const { auth, clean } = setup({
    async open(bus, url) {
      assert.equal(url, start);
      bus.emit('expo:ExpoLinking:onURLReceived', { url: target + '?state=test&result=ok' });
      return { type: 'opened' };
    },
  });
  const redirectUri = auth.makeRedirectUri({ path: 'callback' });
  assert.equal(redirectUri, target);
  assert.equal(auth.makeRedirectUri({ native: 'demo:/redirect' }), 'demo:/redirect');
  assert.equal(
    auth.makeRedirectUri({ scheme: 'demo', path: 'callback', isTripleSlashed: true }),
    'demo:///callback'
  );
  const request = new auth.AuthRequest({ clientId: 'offline-example', state: 'test', redirectUri });
  const result = await request.promptAsync({}, { url: start });
  assert.equal(result.type, 'success');
  assert.equal(result.params.result, 'ok');
  clean();
});

test('foreground before onNewWant leaves time for the matching redirect, with one cleanup', async () => {
  const { web, bus, timers, clean } = setup();
  const pending = web.openAuthSessionAsync(start, target);
  bus.emit('change', 'active');
  assert.equal(timers.size, 0);
  bus.emit('change', 'background');
  bus.emit('change', 'active');
  assert.equal(timers.size, 1);
  for (const url of ['other://callback', 'demo://callback-other', 'demo://callback/more'])
    bus.emit('url', { url });
  const url = target + '#result=ok';
  bus.emit('expo:ExpoLinking:onURLReceived', { url });
  bus.emit('url', { url });
  assert.deepEqual(await pending, { type: 'success', url });
  clean();
  const again = web.openAuthSessionAsync(start, target);
  web.dismissAuthSession();
  assert.deepEqual(await again, { type: 'dismiss' });
  clean();
});

test('React Native URL fallback preserves fixed query parameters and AuthRequest state validation', async () => {
  const { auth, bus, clean } = setup({ expoLinking: false });
  const redirectUri = auth.makeRedirectUri({ path: 'callback', queryParams: { screen: 'test' } });
  const request = new auth.AuthRequest({ clientId: 'offline-example', state: 'test', redirectUri });
  const pending = request.promptAsync({}, { url: start });
  assert.deepEqual(await request.promptAsync({}, { url: start }), { type: 'locked' });
  bus.emit('url', { url: redirectUri + '-other&state=test' });
  bus.emit('url', { url: redirectUri + '&state=different' });
  const result = await pending;
  assert.equal(result.type, 'error');
  assert.equal(result.error.code, 'state_mismatch');
  clean();
});

test('manual return, explicit cancellation and open failure all release listeners and session locks', async () => {
  const { auth, web, bus, clean, flushTimers } = setup();
  const pending = web.openAuthSessionAsync(start, target);
  await assert.rejects(web.openAuthSessionAsync(start, target), /already open/);
  bus.emit('change', 'background');
  bus.emit('change', 'active');
  flushTimers();
  assert.deepEqual(await pending, { type: 'dismiss' });
  clean();
  const cancel = web.openAuthSessionAsync(start);
  auth.dismiss();
  assert.deepEqual(await cancel, { type: 'dismiss' });
  auth.dismiss();
  clean();
  const failure = setup({
    open: async () => {
      throw Error('Cannot open link');
    },
  });
  await assert.rejects(failure.web.openAuthSessionAsync(start, target), /Cannot open link/);
  failure.clean();
});

test('iOS retains its native session and Android uses its existing AppState behavior', async () => {
  const ios = setup({ os: 'ios' });
  ios.browser.openAuthSessionAsync = async (url, redirect) => ({ type: 'success', url: redirect });
  assert.deepEqual(await ios.web.openAuthSessionAsync(start, target), {
    type: 'success',
    url: target,
  });
  ios.clean();
  const android = setup({ os: 'android' });
  const pending = android.web.openAuthSessionAsync(start, target);
  android.bus.emit('change', 'background');
  android.bus.emit('change', 'active');
  assert.deepEqual(await pending, { type: 'dismiss' });
  android.clean();
});
