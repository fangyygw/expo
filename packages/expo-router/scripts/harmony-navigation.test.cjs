const sdk=require('../../../tools/harmony/companion/test-paths.cjs');
// Run after compiling expo-router. Exercise the files consumed by Metro with
// React and the vendored TabRouter, substituting only the native host controls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const React = sdk.fromApp('react');
const {act,create}=sdk.renderer;
const { resolve } = require(
  require.resolve('@expo/metro/metro-resolver', {
    paths: [path.join(sdk.repo,'packages/@expo/metro-config')],
  })
);
const { TabRouter } = require(sdk.file('expo-router/build/react-navigation/routers/TabRouter.js'));
const CommonActions = require(sdk.file('expo-router/build/react-navigation/routers/CommonActions.js'));
const root = sdk.modules['expo-router'].source;
const h = React.createElement;
global.IS_REACT_ACT_ENVIRONMENT = true;

function metro(from, name, platform = 'harmony') {
  const context = {
    originModulePath: path.resolve(root, from),
    assetExts: new Set(),
    sourceExts: ['js', 'jsx', 'ts', 'tsx'],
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
  };
  const {withCompanionFiles}=require('../../../packages/@expo/metro-config/build/harmonyResolver');
  const resolver=withCompanionFiles(resolve,{root:path.join(sdk.repo,'apps/expo-example'),modules:sdk.modules});
  return resolver(context, name, platform).filePath;
}

const tabs = 'build/react-navigation/material-top-tabs';
const view = metro(
  tabs + '/navigators/createMaterialTopTabNavigator.js',
  '../views/MaterialTopTabView'
);
const bar = metro(view, './MaterialTopTabBar');
const split = metro('unstable-split-view.js', './build/split-view');

test('Metro selects the Harmony views through both public entries and preserves iOS', () => {
  const top = metro('js-top-tabs.js', './build/layouts/TopTabs');
  const client = metro(top, './TopTabsClient');
  const exportsFile = metro(client, '../react-navigation/material-top-tabs');
  assert.equal(metro(exportsFile, './views/MaterialTopTabView'), view);
  assert.equal(metro(exportsFile, './views/MaterialTopTabBar'), bar);
  assert.equal(
    metro('unstable-split-view.js', './build/split-view', 'ios'),
    path.join(root, 'build/split-view/index.js')
  );
  assert.equal(
    metro(exportsFile, './views/MaterialTopTabView', 'ios'),
    path.join(root, tabs, 'views/MaterialTopTabView.js')
  );
  for (const file of [top, client, exportsFile, bar, view, split]) {
    assert.doesNotMatch(
      fs.readFileSync(file, 'utf8'),
      /require\(["']react-native-(tab-view|pager-view|screens\/experimental)["']\)/
    );
  }
  for (const file of [split, bar, view]) assert.ok(file.endsWith('.harmony.js'));
});

function load(file, mocks) {
  const exports = {};
  new Function('exports', 'require', fs.readFileSync(file, 'utf8'))(exports, (id) => {
    if (id === 'react' || id === 'react/jsx-runtime') return sdk.fromApp(id);
    assert.ok(Object.hasOwn(mocks, id), 'Unexpected dependency ' + id);
    return mocks[id];
  });
  return exports;
}
class Value {
  constructor(n) {
    this.setValue(n);
  }
  setValue(n) {
    this.n = n;
  }
  interpolate(config) {
    return config;
  }
  stopAnimation() {}
}
const native = {
  I18nManager: { isRTL: false },
  View: 'View',
  Pressable: 'Pressable',
  Text: 'Text',
  ScrollView: 'ScrollView',
  Animated: {
    Value,
    View: 'Scene',
    timing: (value, { toValue }) => ({ start: () => value.setValue(toValue), stop() {} }),
  },
  StyleSheet: {
    create: (styles) => styles,
    absoluteFill: { position: 'absolute' },
    hairlineWidth: 1,
  },
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 900, height: 640 }),
  PanResponder: { create: (props) => ({ panHandlers: props }) },
  Keyboard: { dismiss() {} },
};

test('press cancellation, lazy mount, swipe and back follow the vendored TabRouter', () => {
  const mocks = {
    'react-native': native,
    '../../native': {
      CommonActions,
      useLocale: () => ({ direction: 'ltr' }),
      useTheme: () => ({ colors: { primary: 'blue' } }),
    },
    '../utils/TabAnimationContext': require(sdk.file('expo-router/build/react-navigation/material-top-tabs/utils/TabAnimationContext.js')),
  };
  const { MaterialTopTabView } = load(view, { ...mocks, './MaterialTopTabBar': load(bar, mocks) });
  const router = TabRouter({ backBehavior: 'history' });
  const params = { routeNames: ['Feed', 'Details'], routeParamList: {}, routeGetIdList: {} };
  const events = [];
  let prevent = true,
    state,
    tree;
  const navigation = {
    emit: (event) => {
      events.push(event.type);
      return { defaultPrevented: prevent };
    },
    dispatch: (action) => {
      if (action.type === 'NAVIGATE') assert.equal(action.target, state.key);
      state = router.getStateForAction(state, action, params);
      tree.update(render());
    },
  };
  state = router.getInitialState(params);
  const render = () =>
    h(MaterialTopTabView, {
      navigation,
      state,
      descriptors: Object.fromEntries(
        state.routes.map((route) => [
          route.key,
          {
            options: {
              lazy: true,
              tabBarButtonTestID: route.name,
              tabBarLabel: 'Open ' + route.name,
            },
            render: () => h('Page', { name: route.name }),
          },
        ])
      ),
    });
  act(() => {
    tree = create(render());
  });
  const details = () => tree.root.findByProps({ testID: 'Details' }).props;
  const pages = () => tree.root.findAllByType('Page');
  assert.equal(pages().length, 1);
  assert.equal(details().accessibilityLabel, 'Open Details');
  act(() => {
    details().onLongPress();
    details().onPress();
  });
  assert.equal(state.index, 0);
  prevent = false;
  act(() => details().onPress());
  assert.equal(state.index, 1);
  assert.equal(details().accessibilityState.selected, true);
  assert.equal(pages().length, 2);
  act(() => navigation.dispatch(CommonActions.goBack()));
  assert.equal(state.index, 0);
  assert.equal(pages().length, 2);
  const pan = tree.root.find((item) => !!item.props.onPanResponderRelease).props;
  assert.equal(pan.onMoveShouldSetPanResponder(null, { dx: -90, dy: 180 }), false);
  assert.equal(pan.onMoveShouldSetPanResponder(null, { dx: -90, dy: 1 }), true);
  act(() => pan.onPanResponderGrant());
  act(() => pan.onPanResponderRelease(null, { dx: -330, vx: 0 }));
  assert.equal(state.index, 1);
  assert.deepEqual(events, ['tabLongPress', 'tabPress', 'tabPress', 'swipeStart', 'swipeEnd']);
  act(() => tree.unmount());
});

test('split layout responds to its container, route changes, ref.show, inspector and back', () => {
  let beforeRemove;
  let pathname = '/one',
    back,
    tree;
  const { SplitView } = load(split, {
    'react-native': {
      ...native,
      BackHandler: {
        addEventListener: (_, fn) => {
          back = fn;
          return {
            remove: () => {
              back = undefined;
            },
          };
        },
      },
    },
    'react-native-safe-area-context': { SafeAreaProvider: 'SafeAreaProvider' },
    '../layouts/IsWithinLayoutContext': { IsWithinLayoutContext: React.createContext(false) },
    '../views/Navigator': { Slot: 'Slot' },
    '../react-navigation/native': {
      useIsFocused: () => true,
      NavigationRouteContext: React.createContext({ key: 'split' }),
      PreventRemoveContext: React.createContext({}),
      useNavigation: () => ({
        dispatch() {
          assert.fail('Unexpected stack pop');
        },
      }),
      usePreventRemove: (enabled, cb) =>
        React.useEffect(() => {
          beforeRemove = enabled ? cb : undefined;
          return () => {
            beforeRemove = undefined;
          };
        }, [enabled, cb]),
    },
    '../hooks/usePathname': { usePathname: () => pathname },
  });
  const ref = React.createRef();
  const log = [];
  const render = (showInspector = false) =>
    h(
      SplitView,
      {
        ref,
        showInspector,
        topColumnForCollapsing: 'primary',
        columnMetrics: { preferredPrimaryColumnWidthOrFraction: 0.3 },
        onCollapse: () => log.push('collapse'),
        onExpand: () => log.push('expand'),
        onInspectorHide: () => log.push('hide'),
      },
      h(SplitView.Column, null, h('Sidebar')),
      h(SplitView.Inspector, null, h('Details'))
    );
  act(() => {
    tree = create(render());
  });
  const resize = (width) =>
    act(() => tree.root.findByType('View').props.onLayout({ nativeEvent: { layout: { width } } }));
  const slot = () => tree.root.findByType('Slot').parent;
  const side = () => tree.root.findByType('Sidebar').parent.parent.parent;
  const style = (node) => Object.assign({}, ...node.props.style.filter(Boolean));
  assert.equal(style(side()).width, 270);
  assert.notEqual(style(slot()).display, 'none');
  resize(390);
  assert.equal(style(slot()).display, 'none');
  pathname = '/two';
  act(() => tree.update(render()));
  assert.notEqual(style(slot()).display, 'none');
  assert.equal(style(side()).display, 'none');
  act(() => {
    assert.equal(back(), true);
  });
  assert.equal(style(slot()).display, 'none');
  assert.equal(back, undefined);
  assert.equal(beforeRemove, undefined);
  act(() => ref.current.show('secondary'));
  act(() => beforeRemove({ data: { action: { type: 'POP', payload: { count: 1 } } } }));
  assert.equal(style(slot()).display, 'none');
  assert.equal(beforeRemove, undefined);
  act(() => ref.current.show('secondary'));
  assert.notEqual(style(slot()).display, 'none');
  const pan = tree.root.find((item) => !!item.props.onPanResponderRelease).props;
  assert.ok(pan.onMoveShouldSetPanResponder({ nativeEvent: { pageX: 50 } }, { dx: 35, dy: 2 }));
  act(() => pan.onPanResponderRelease(null, { dx: 82, vx: 0 }));
  assert.equal(style(slot()).display, 'none');
  act(() => ref.current.show('secondary'));
  act(() => tree.update(render(true)));
  assert.equal(tree.root.findAllByType('Details').length, 1);
  act(() => tree.root.findByProps({ accessibilityLabel: 'Close inspector' }).props.onPress());
  assert.equal(tree.root.findAllByType('Details').length, 0);
  resize(1000);
  assert.deepEqual(log, ['collapse', 'hide', 'expand']);
  assert.equal(style(side()).width, 300);
  assert.notEqual(style(side()).display, 'none');
  act(() => tree.unmount());
  assert.equal(back, undefined);
});
