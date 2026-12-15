// Node-only integration tests for the ExpoAbility -> HarmonyRegistry -> Router
// pipeline. Mount the real hooks and model RNOH's separate "url" device event.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { EventEmitter } = require('node:events');
const ts = require('typescript');
const React = require('react');
const { act, create } = require(
  require.resolve('react-test-renderer', {
    paths: [require.resolve('@testing-library/react-native')],
  })
);
const { resolve } = require(
  require.resolve('@expo/metro/metro-resolver', {
    paths: [path.join(__dirname, '../../@expo/metro-config')],
  })
);
const packages = path.resolve(__dirname, '../..');
const linkingEntry = path.join(packages, 'expo-linking/build/Linking.js');
const adapter = resolve(
  {
    originModulePath: linkingEntry,
    assetExts: new Set(),
    sourceExts: ['js', 'ts'],
    preferNativePlatform: true,
    getPackageForModule: () => null,
    redirectModulePath: (p) => p,
    doesFileExist: fs.existsSync,
    fileSystemLookup(file) {
      const entry = fs.statSync(file, { throwIfNoEntry: false });
      return entry
        ? { exists: true, type: entry.isDirectory() ? 'd' : 'f', realPath: file }
        : { exists: false };
    },
  },
  './RNLinking',
  'harmony'
).filePath;
global.IS_REACT_ACT_ENVIRONMENT = true;
process.env.EXPO_OS = 'harmony';
global.__DEV__ = false;

function load(relative, mocks = {}) {
  const file = path.resolve(packages, relative);
  const fallback = createRequire(file);
  const code = fs.readFileSync(file, 'utf8').split('\n@Component\n')[0];
  const source =
    file.endsWith('.ets') || file.endsWith('.ts') || file.includes('/expo-linking/build/')
      ? ts.transpileModule(code, {
          compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.CommonJS,
            esModuleInterop: true,
          },
        }).outputText
      : code;
  const exports = {};
  new Function('exports', 'require', source)(exports, (id) =>
    Object.hasOwn(mocks, id) ? mocks[id] : fallback(id)
  );
  return exports;
}

const nativeCore = 'expo-modules-core/harmony/library/src/main/ets/';
const moduleBase = load(nativeCore + 'ExpoModule.ets');
const rnoh = {
  LifecycleState: { PAUSED: 'paused', READY: 'ready' },
  RNOHPackage: class {},
  UITurboModule: class {
    constructor(ctx) {
      this.ctx = ctx;
    }
  },
  RNAbility: class {
    context = {};
    onCreate(want) {
      this.launchUri = want.uri;
    }
    onNewWant(want) {
      this.events.emit('url', { url: want.uri });
    }
  },
};
const nativePackage = load(nativeCore + 'ExpoPackage.ets', {
  './ExpoModule': moduleBase,
  '@kit.ArkTS': {},
  '@rnoh/react-native-openharmony': rnoh,
});
const { ExpoAbility } = load('expo/harmony/library/src/main/ets/ExpoRoot.ets', {
  '@expo-rnoh/expo-modules-core': nativePackage,
  '@rnoh/react-native-openharmony': rnoh,
});
const { LinkingModule } = load('expo-linking/harmony/library/src/main/ets/LinkingModule.ets', {
  '@expo-rnoh/expo-modules-core': moduleBase,
});
const { createHarmonyRegistry } = load('expo-modules-core/src/HarmonyRegistry.ts', {
  './polyfill/CoreModule': load('expo-modules-core/src/polyfill/CoreModule.ts'),
});
const navigation = {
  ...require('../build/react-navigation/core/validatePathConfig'),
  ...require('../build/react-navigation/core/getActionFromState'),
  useNavigationIndependentTree: () => false,
};
const { getStateFromPath } = load('expo-router/build/fork/getStateFromPath.js', {
  '../react-navigation/native': navigation,
});
const { extractExpoPathFromURL } = require('../build/fork/extractPathFromURL');
const { StackRouter } = require('../build/react-navigation/routers/StackRouter');
const actions = require('../build/react-navigation/routers/CommonActions');
const routes = { screens: { index: '', details: 'details' }, initialRouteName: 'index' };

function setup(cold, pending) {
  const events = new EventEmitter();
  const ability = new ExpoAbility();
  ability.events = events;
  ability.onCreate({ uri: cold });
  if (pending) ability.onNewWant({ uri: pending });
  const provider = new nativePackage.ExpoPackage();
  provider.createModules = (ctx) => [new LinkingModule(ctx)];
  const bridge = provider.getUITurboModuleFactoryByNameMap().get('ExpoModulesCore')({
    launchUri: ability.launchUri,
    uiAbilityContext: ability.context,
    rnInstance: {
      emitDeviceEvent: (name, payload) => events.emit(name, payload),
      getLifecycleState: () => rnoh.LifecycleState.READY,
      subscribeToLifecycleEvents(name, callback) {
        events.on(name, callback);
        return () => events.off(name, callback);
      },
    },
  });
  const register = (name, callback) => {
    events.on(name, callback);
    return { remove: () => events.off(name, callback) };
  };
  const modules = createHarmonyRegistry(bridge, register);
  const Platform = { OS: 'harmony', select: (values) => values.harmony };
  const rn = {
    Platform,
    Linking: {
      getInitialURL: async () => cold,
      addEventListener: register,
      openURL: async (url) => {
        ability.onNewWant({ uri: url });
      },
    },
  };
  const config = { scheme: 'sample' };
  const mocks = {
    'react-native': rn,
    'expo-modules-core': { Platform, requireNativeModule: (name) => modules[name] },
    'expo-constants': {
      __esModule: true,
      default: { executionEnvironment: 'standalone', expoConfig: config, linkingUri: '' },
      ExecutionEnvironment: { Standalone: 'standalone' },
    },
  };
  const linkFile = (name) => load('expo-linking/build/' + name + '.js', mocks);
  for (const name of ['ExpoLinking', 'Schemes', 'validateURL', 'createURL', 'Linking.types'])
    mocks['./' + name] = linkFile(name);
  mocks['./RNLinking'] = load(adapter, mocks);
  const Linking = load(linkingEntry, mocks);
  const runtime = {
    'expo-linking': Linking,
    'react-native': rn,
    '../react-navigation/native': navigation,
  };
  const { useLinking } = load('expo-router/build/fork/useLinking.native.js', runtime);
  const router = load('expo-router/build/link/linking.js', {
    ...runtime,
    '../fork/getPathFromState': {},
    '../fork/getStateFromPath': { getStateFromPath },
    '../fork/useLinking': {
      getInitialURLWithTimeout() {
        throw Error('unexpected RNOH fallback');
      },
    },
    '../getRoutesRedirects': load('expo-router/build/getRoutesRedirects.js', runtime),
  });
  return {
    Linking,
    router,
    useLinking,
    events,
    config,
    deliver: (uri) => ability.onNewWant({ uri }),
  };
}

test('cold launch and pre-registry Wants reach the synchronous route state with intact params', async () => {
  assert.equal(path.basename(adapter), 'RNLinking.harmony.js');
  for (const prefix of ['sample://', 'sample:///']) {
    const url = prefix + 'details?name=A%26B%2B%25&tag=one&tag=two#section';
    const { Linking, router } = setup(url);
    assert.equal(router.getInitialURL(), url);
    assert.equal(Linking.getLinkingURL(), url);
    assert.equal(await Linking.getInitialURL(), url);
    const state = getStateFromPath(extractExpoPathFromURL([], url), routes);
    assert.deepEqual(
      state.routes.map((r) => r.name),
      ['index', 'details']
    );
    assert.equal(state.routes[1].params.name, 'A&B+%');
    assert.deepEqual(state.routes[1].params.tag, ['one', 'two']);
    assert.equal(state.routes[1].params['#'], 'section');
    assert.equal((await Linking.parseInitialURLAsync()).queryParams.name, 'A&B+%');
  }
  const latest = 'sample:///details?from=pending';
  assert.equal(setup('sample://', latest).router.getInitialURL(), latest);
});

test('both linking hooks, URL listeners and Router get each warm delivery once, then back works', async () => {
  const { Linking, router, useLinking, events, deliver } = setup();
  const stack = StackRouter({ initialRouteName: 'index' });
  const options = { routeNames: ['index', 'details'], routeParamList: {}, routeGetIdList: {} };
  let state = stack.getInitialState(options);
  let calls = 0,
    rendered,
    tree;
  const ref = {
    current: {
      getRootState: () => state,
      dispatch: (action) => {
        calls++;
        state = stack.getStateForAction(state, action, options);
      },
    },
  };
  const linkOptions = {
    prefixes: [],
    config: routes,
    getStateFromPath,
    subscribe: router.subscribe(),
  };
  const onUnhandled = () => {};
  function Test() {
    rendered = [Linking.useURL(), Linking.useLinkingURL()];
    useLinking(ref, linkOptions, onUnhandled);
    return null;
  }
  act(() => {
    tree = create(React.createElement(Test));
  });
  const received = [];
  const sub = Linking.addEventListener('url', (event) => received.push(event.url));
  const url = 'sample://details?id=42';
  await act(async () => {
    assert.equal(await Linking.openURL(url), true);
  });
  assert.deepEqual(rendered, [url, url]);
  assert.deepEqual(received, [url]);
  assert.equal(events.listenerCount('url'), 0);
  assert.equal(calls, 1);
  assert.equal(state.routes[state.index].params.id, '42');
  state = stack.getStateForAction(state, actions.goBack(), options);
  assert.equal(state.routes[state.index].name, 'index');
  // A later deliberate opening of the same URL remains a real event.
  act(() => deliver(url));
  assert.equal(calls, 2);
  sub.remove();
  act(() => tree.unmount());
  assert.equal(events.listenerCount('expo:ExpoLinking:onURLReceived'), 0);
  deliver('sample:///details?id=other');
  assert.equal(calls, 2);
  assert.equal(received.length, 2);
});

test('startup gap replays the latest unread URL once and clear never resurrects RNOH launch URI', async () => {
  const { router, Linking, deliver, config } = setup('sample://details?id=1');
  assert.equal(router.getInitialURL(), 'sample://details?id=1');
  deliver('sample:///details?id=2');
  const history = [];
  const unsubscribe = router.subscribe()((url) => history.push(url));
  unsubscribe();
  const remove = router.subscribe()((url) => history.push(url));
  assert.deepEqual(history, ['sample:///details?id=2']);
  Linking.clearInitialURL();
  assert.equal(await Linking.getInitialURL(), null);
  assert.equal(Linking.getLinkingURL(), null);
  config.harmony = { scheme: [] };
  assert.deepEqual(Linking.collectManifestSchemes(), []);
  assert.equal(router.getInitialURL(), '/');
  assert.throws(() => Linking.createURL('details'), /no custom scheme/);
  config.harmony = { scheme: 'override' };
  assert.deepEqual(Linking.collectManifestSchemes(), ['override']);
  deliver('override://details?id=3');
  assert.equal(history.at(-1), 'override://details?id=3');
  remove();
});
