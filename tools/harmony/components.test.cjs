// Mount the actual Harmony implementations. Metro selection is checked separately
// by audit-components.cjs. Host strings stand in for ArkUI nodes in this suite.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const packages = path.resolve(__dirname, '../../packages');
const fromJest = createRequire(path.join(packages, 'jest-expo/package.json'));
const renderer = fromJest('react-test-renderer');
const fromUI = createRequire(path.join(packages, 'expo-ui/package.json'));
const React = fromUI('react');
const h = React.createElement;
const views = require('../../packages/expo-ui/expo-module.config.json').harmony.views;
const rn = {
  StyleSheet: { create: (x) => x, flatten: (x) => x, absoluteFill: { position: 'absolute' } },
  View: 'View',
  Text: 'Text',
  Image: 'Image',
  Pressable: 'Pressable',
  Modal: 'Modal',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  useColorScheme: () => 'light',
  useWindowDimensions: () => ({ width: 400, height: 800 }),
  processColor: () => -65536,
  requireNativeComponent: (name) => name,
};
const modules = {
  react: React,
  'react/jsx-runtime': fromUI('react/jsx-runtime'),
  'react-native': rn,
  'react-native-safe-area-context': {
    useSafeAreaInsets: () => ({ bottom: 12, left: 0, right: 0 }),
  },
  './utils/icon': { useAwaitedScreensIcon: (icon) => icon },
  expo: {
    requireNativeView: (module, name) => {
      const id = module + '_' + name;
      assert.ok(views[id], 'Unregistered ' + id);
      return id;
    },
  },
};
const cache = new Map();
function load(file) {
  const source = ['.harmony.tsx', '.tsx', '.ts']
    .map((suffix) => file + suffix)
    .find((f) => fs.existsSync(f));
  assert.ok(source, 'Missing ' + file);
  if (cache.has(source)) return cache.get(source);
  const { outputText } = ts.transpileModule(fs.readFileSync(source, 'utf8'), {
    fileName: source,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const result = {};
  cache.set(source, result);
  const resolve = (name) => {
    if (Object.hasOwn(modules, name)) return modules[name];
    assert.ok(name.startsWith('.'), 'Unexpected import ' + name);
    return load(path.resolve(path.dirname(source), name));
  };
  new Function('exports', 'require', outputText)(result, resolve);
  return result;
}
function control(dir, name) {
  return load(path.join(packages, 'expo-ui/src/community', dir, name))[name];
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
function mount(t, view, createNodeMock) {
  let tree;
  React.act(() => {
    tree = renderer.create(view, { createNodeMock });
  });
  t.after(() => React.act(() => tree.unmount()));
  return tree;
}

test('NativeTabs keeps both screens mounted, reports blocked presses and renders selected icons', (t) => {
  const { NativeTabsView } = load(
    path.join(packages, 'expo-router/src/native-tabs/NativeTabsView')
  );
  const calls = [];
  const tabs = ['home', 'details'].map((name, i) => ({
    routeKey: name,
    name,
    options: { disabled: !!i, selectedIcon: { src: 15 }, badgeValue: i ? '3' : undefined },
    contentRenderer: () => h('Page', { name }),
  }));
  const show = (focusedIndex) =>
    h(NativeTabsView, { tabs, focusedIndex, provenance: 7, onTabChange: (e) => calls.push(e) });
  const tree = mount(t, show(0));
  const first = tree.root.findAllByType('Page')[0];
  const buttons = tree.root.findAllByType('Pressable');
  assert.equal(tree.root.findByType('Image').props.source, 15);
  buttons[1].props.onPress();
  assert.equal(calls[0].isPrevented, true);
  tabs[1].options.disabled = false;
  React.act(() => tree.update(show(0)));
  buttons[1].props.onPress();
  assert.deepEqual(calls[1], {
    selectedKey: 'details',
    provenance: 8,
    isNativeAction: true,
    isPrevented: false,
  });
  React.act(() => tree.update(show(1)));
  assert.equal(tree.root.findAllByType('Page')[0], first);
  assert.equal(tree.root.findAllByType('Pressable')[1].props.accessibilityState.selected, true);
});

test('PagerView supports initial page, imperative movement, resize and deduplicated swipe events', (t) => {
  const Pager = control('pager-view', 'PagerView'),
    ref = React.createRef(),
    events = [],
    moves = [];
  const tree = mount(
    t,
    h(
      Pager,
      {
        ref,
        initialPage: 1,
        pageMargin: 8,
        onPageSelected: (e) => events.push(e.nativeEvent.position),
      },
      h('First'),
      h('Second')
    ),
    () => ({ scrollTo: (options) => moves.push(options) })
  );
  const layout = (width) =>
    React.act(() =>
      tree.root.findAllByType('View')[0].props.onLayout({ nativeEvent: { layout: { width } } })
    );
  layout(300);
  layout(400);
  assert.deepEqual(
    moves.map((m) => m.x),
    [308, 408]
  );
  React.act(() => ref.current.setPageWithoutAnimation(0));
  React.act(() => ref.current.setPage(7));
  const swipe = () =>
    tree.root
      .findByType('ScrollView')
      .props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: 408 } } });
  React.act(swipe);
  React.act(swipe);
  React.act(() => ref.current.setScrollEnabled(false));
  assert.equal(tree.root.findByType('ScrollView').props.scrollEnabled, false);
  assert.deepEqual(events, [1, 0, 1]);
});

test('MaskedView draws the non-interactive alpha layer after children', (t) => {
  const Mask = control('masked-view', 'MaskedView');
  const tree = mount(t, h(Mask, { maskElement: h('Mask') }, h('Content')));
  const group = tree.root.findByType('ExpoMaskGroup');
  assert.deepEqual(
    group.children.map((x) => x.type),
    ['Content', 'ExpoMaskLayer']
  );
  assert.equal(group.children[1].props.pointerEvents, 'none');
  assert.equal(group.children[1].children[0].type, 'Mask');
});

test('community picker preserves typed values, disabled items and index', (t) => {
  const Picker = control('picker', 'Picker'),
    ref = React.createRef(),
    calls = [];
  const tree = mount(
    t,
    h(
      Picker,
      { ref, selectedValue: 0, onValueChange: (v, i) => calls.push([v, i]) },
      ...[0, 1, 2].map((n) =>
        h(Picker.Item, { key: n, value: n, label: String(n), enabled: n !== 1 })
      )
    )
  );
  React.act(() => ref.current.focus());
  const rows = tree.root.findAllByProps({ accessibilityRole: 'radio' });
  assert.equal(rows[1].props.disabled, true);
  React.act(() => rows[2].props.onPress());
  assert.deepEqual(calls, [[2, 2]]);
  assert.equal(tree.root.findAllByType('Modal').length, 0);
});

test('menu filters hidden actions and reports the leaf id once', (t) => {
  const Menu = control('menu', 'MenuView'),
    ref = React.createRef(),
    calls = [];
  const tree = mount(
    t,
    h(
      Menu,
      {
        ref,
        actions: [
          { title: 'hidden', attributes: { hidden: true } },
          { title: 'More', subactions: [{ title: 'Zoom', id: 'z' }] },
        ],
        onOpenMenu: () => calls.push('open'),
        onCloseMenu: () => calls.push('close'),
        onPressAction: (e) => calls.push(e.nativeEvent.event),
      },
      h('Trigger')
    )
  );
  React.act(() => ref.current.show());
  const choose = () => tree.root.findByProps({ accessibilityRole: 'menuitem' }).props.onPress();
  React.act(choose);
  React.act(choose);
  assert.deepEqual(calls, ['open', 'z', 'close']);
});

test('date and time merge, clamp and commit only on confirmation', (t) => {
  const Picker = control('datetime-picker', 'DateTimePicker'),
    calls = [];
  const date = new Date(2026, 4, 6, 12, 34),
    max = new Date(2026, 4, 8, 16, 30);
  const tree = mount(
    t,
    h(Picker, {
      mode: 'datetime',
      value: date,
      maximumDate: max,
      onValueChange: (_, value) => calls.push(value),
    })
  );
  const update = (n, d) =>
    React.act(() =>
      tree.root.findAllByType('ExpoUI_Control')[n].props.onValueChange({ nativeEvent: d.getTime() })
    );
  update(0, new Date(2026, 4, 8));
  assert.equal(new Date(tree.root.findAllByType('ExpoUI_Control')[1].props.value).getMinutes(), 34);
  update(1, new Date(2000, 0, 1, 20, 12));
  assert.equal(calls.length, 0);
  React.act(() => tree.root.findAllByProps({ accessibilityRole: 'button' })[1].props.onPress());
  assert.deepEqual(calls, [max]);
});

test('slider quantizes from the minimum and clamps at configured limits', (t) => {
  const Slider = control('slider', 'Slider'),
    calls = [];
  const tree = mount(
    t,
    h(Slider, {
      value: 3,
      minimumValue: 1,
      maximumValue: 11,
      step: 2,
      upperLimit: 8,
      onValueChange: (v) => calls.push(v),
    })
  );
  for (const value of [4.9, 11])
    React.act(() =>
      tree.root.findByType('ExpoUI_Control').props.onValueChange({ nativeEvent: value })
    );
  assert.deepEqual(calls, [5, 8]);
});

test('sheet methods update snap heights and fire one close/dismiss pair', (t) => {
  const Sheet = control('bottom-sheet', 'BottomSheet'),
    ref = React.createRef(),
    calls = [];
  const tree = mount(
    t,
    h(
      Sheet,
      {
        ref,
        index: -1,
        snapPoints: ['25%', '75%'],
        onChange: (n) => calls.push(n),
        onClose: () => calls.push('close'),
        onDismiss: () => calls.push('dismiss'),
      },
      h('Content')
    )
  );
  React.act(() => ref.current.present());
  React.act(() => ref.current.expand());
  assert.ok(
    tree.root
      .findAllByType('View')
      .some((node) => node.props.style?.some?.((style) => style?.height === 600))
  );
  React.act(() => {
    ref.current.close();
    ref.current.dismiss();
  });
  assert.deepEqual(calls, [0, 1, -1, 'close', 'dismiss']);
  assert.equal(tree.root.findAllByType('Modal').length, 0);
});
