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
const fromUI = createRequire(path.resolve(__dirname, '../../apps/expo-example/package.json'));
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
  const uiRoot = path.resolve(__dirname, '../../packages/expo-ui/overlay');
  const upstream = path.resolve(__dirname, '../../apps/expo-example/node_modules/@expo/ui');
  const inputs = file.startsWith(uiRoot + path.sep)
    ? [file, path.join(upstream, path.relative(uiRoot, file))]
    : [file];
  const source = inputs
    .flatMap((base) => ['.harmony.tsx', '.tsx', '.ts'].map((suffix) => base + suffix))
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
  return load(path.resolve(__dirname, '../../packages/expo-ui/overlay/src/community', dir, name))[
    name
  ];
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
    path.resolve(__dirname, '../../packages/expo-router/overlay/src/native-tabs/NativeTabsView')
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

test('PagerView uses native Swiper with ExpoSurface page slots and deduplicated events', (t) => {
  const Pager = control('pager-view', 'PagerView'),
    ref = React.createRef(),
    events = [],
    states = [];
  const tree = mount(
    t,
    h(
      Pager,
      {
        ref,
        initialPage: 1,
        pageMargin: 8,
        onPageSelected: (e) => events.push(e.nativeEvent.position),
        onPageScrollStateChanged: (e) => states.push(e.nativeEvent.pageScrollState),
      },
      h('First'),
      h('Second')
    )
  );
  React.act(() =>
    tree.root
      .findAllByType('View')[0]
      .props.onLayout({ nativeEvent: { layout: { width: 360, height: 120 } } })
  );
  const surfaces = tree.root.findAllByType('ExpoSurface');
  const pager = tree.root.findByType('ExpoUI_Control');
  assert.equal(pager.props.kind, 'pager');
  assert.equal(pager.props.value, 1);
  assert.equal(pager.props.pageMargin, 8);
  assert.deepEqual(
    pager.props.slotIds,
    surfaces.map((s) => s.props.nativeID)
  );
  React.act(() => ref.current.setPageWithoutAnimation(0));
  assert.equal(tree.root.findByType('ExpoUI_Control').props.pageAnimated, false);
  React.act(() => ref.current.setPage(1));
  assert.equal(tree.root.findByType('ExpoUI_Control').props.pageAnimated, true);
  React.act(() => ref.current.setPage(7));
  React.act(() => tree.root.findByType('ExpoUI_Control').props.onValueChange({ nativeEvent: 1 }));
  React.act(() => tree.root.findByType('ExpoUI_Control').props.onValueChange({ nativeEvent: 1 }));
  React.act(() => ref.current.setScrollEnabled(false));
  React.act(() =>
    tree.root.findByType('ExpoUI_Control').props.onPageScrollStateChanged({ nativeEvent: 'dragging' })
  );
  assert.equal(tree.root.findByType('ExpoUI_Control').props.disabled, true);
  assert.deepEqual(events, [0, 1]);
  assert.deepEqual(states, ['dragging']);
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

test('community picker uses native Select/TextPickerDialog and guards disabled items', (t) => {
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
  const before = tree.root.findByType('ExpoUI_Control').props.openGeneration;
  React.act(() => ref.current.focus());
  const picker = tree.root.findByType('ExpoUI_Control');
  assert.equal(picker.props.kind, 'picker');
  assert.equal(picker.props.openGeneration, before + 1);
  assert.deepEqual(picker.props.disabledIndices, [1]);
  React.act(() => picker.props.onValueChange({ nativeEvent: 1 }));
  React.act(() => picker.props.onValueChange({ nativeEvent: 2 }));
  assert.deepEqual(calls, [[2, 2]]);
  assert.equal(tree.root.findAllByType('Modal').length, 0);
});

test('SegmentedControl binds native SegmentButton and guards disabled state', (t) => {
  const Seg = control('segmented-control', 'SegmentedControl'),
    calls = [];
  const tree = mount(
    t,
    h(Seg, {
      values: ['A', 'B', 'C'],
      selectedIndex: 1,
      tintColor: '#2563EB',
      onValueChange: (v) => calls.push(v),
      onChange: (e) => calls.push(e.nativeEvent.selectedSegmentIndex),
    })
  );
  const seg = tree.root.findByType('ExpoUI_Control');
  assert.equal(seg.props.kind, 'segmented');
  assert.equal(seg.props.value, 1);
  assert.deepEqual(seg.props.choices, ['A', 'B', 'C']);
  React.act(() => seg.props.onValueChange({ nativeEvent: 2 }));
  React.act(() => seg.props.onValueChange({ nativeEvent: 9 }));
  assert.deepEqual(calls, ['C', 2]);
});

test('menu serializes hidden-filtered actions to native bindMenu and reports callbacks', (t) => {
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
  const before = tree.root.findByType('ExpoUI_Control').props.openGeneration;
  React.act(() => ref.current.show());
  const menu = tree.root.findByType('ExpoUI_Control');
  assert.equal(menu.props.kind, 'menu');
  assert.equal(menu.props.openGeneration, before + 1);
  const parsed = JSON.parse(menu.props.menuJson);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].subactions[0].id, 'z');
  React.act(() => menu.props.onOpen());
  React.act(() => menu.props.onPress({ nativeEvent: 'z' }));
  React.act(() => menu.props.onClose());
  assert.deepEqual(calls, ['open', 'z', 'close']);
  assert.equal(tree.root.findAllByType('Modal').length, 0);
});

test('date and time dialog uses native datetimeDialog control and clamps confirmed value', (t) => {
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
  const dialog = tree.root.findByType('ExpoUI_Control');
  assert.equal(dialog.props.kind, 'datetimeDialog');
  assert.equal(dialog.props.mode, 'datetime');
  assert.equal(tree.root.findAllByType('Modal').length, 0);
  React.act(() =>
    dialog.props.onValueChange({ nativeEvent: new Date(2026, 4, 12, 20, 12).getTime() })
  );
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

test('sheet uses native bindSheet with ExpoSurface slot and fires one close/dismiss pair', (t) => {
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
  const sheet = tree.root.findByType('ExpoUI_Control');
  const surface = tree.root.findByType('ExpoSurface');
  assert.equal(sheet.props.kind, 'sheet');
  assert.equal(sheet.props.value, 1);
  assert.equal(sheet.props.step, 1);
  assert.deepEqual(sheet.props.detents, [0.25, 0.75]);
  assert.equal(surface.props.nativeID, sheet.props.slotId);
  assert.equal(surface.props.style.height, 600);
  React.act(() => {
    ref.current.close();
    ref.current.dismiss();
    sheet.props.onDismiss();
  });
  assert.deepEqual(calls, [0, 1, -1, 'close', 'dismiss']);
  assert.equal(tree.root.findAllByType('Modal').length, 0);
});
