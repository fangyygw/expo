const React = require('react');
const renderer = require('react-test-renderer');

jest.mock('react-native', () => ({
  View: 'View',
  Pressable: 'Pressable',
  Image: 'Image',
  Text: 'Text',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  RefreshControl: 'RefreshControl',
  Modal: 'Modal',
  requireNativeComponent: (name) => name,
  StyleSheet: {
    create: (x) => x,
    hairlineWidth: 1,
    flatten: (x) => x,
    absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  },
  processColor: (c) => (c == null ? null : -65536),
  useWindowDimensions: () => ({ width: 400, height: 800 }),
  useColorScheme: () => 'light',
}));
jest.mock('expo', () => ({ requireNativeView: (module, view) => module + '_' + view }));
jest.mock('../hooks', () => ({ useUniversalLifecycle: jest.fn() }));

const { Host, Button, Switch, Slider, Text: UIText } = require('../HarmonyControls');
const { Icon } = require('../Icon/index.harmony');
const { Picker } = require('../Picker/Picker.harmony');
const { PickerItem } = require('../Picker/PickerItem');
const { Collapsible } = require('../Collapsible/index.harmony');
const { BottomSheet } = require('../BottomSheet/index.harmony');
const { List } = require('../List/index.harmony');
const { ListItem } = require('../ListItem/ListItem.harmony');
const { Leading, Supporting, Trailing } = require('../ListItem/ListItemSlots');
const { FieldGroup } = require('../FieldGroup/FieldGroup.harmony');
const { FieldSection } = require('../FieldGroup/FieldSection.harmony');
const { Header, Footer } = require('../FieldGroup/FieldSectionSlots');

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function mount(element) {
  let tree;
  React.act(() => {
    tree = renderer.create(element);
  });
  return tree;
}

function unmount(tree) {
  React.act(() => {
    tree.unmount();
  });
}

it('binds a HarmonyOS system symbol, size and ARGB tint to the native control', () => {
  const name = Icon.select({ ios: 'heart.fill', android: 4, harmony: 'star_fill' });
  const tree = mount(React.createElement(Icon, { name, size: 30, color: 'red' }));
  const icon = tree.root.findByType('ExpoUI_Control');
  expect(icon.props).toMatchObject({
    kind: 'icon',
    glyph: 'star_fill',
    iconSize: 30,
    tint: '#ffff0000',
  });
  const aliasTree = mount(React.createElement(Icon, { name: 'house.fill' }));
  expect(aliasTree.root.findByType('ExpoUI_Control').props.glyph).toBe('house_fill');
  const imageTree = mount(
    React.createElement(Icon, { name: { harmony: { uri: 'file:///icon.png' } } })
  );
  expect(imageTree.root.findByType('Image')).toBeTruthy();
  unmount(tree);
  unmount(aliasTree);
  unmount(imageTree);
});

it('maps Picker indices to typed values and rejects invalid or disabled events', () => {
  const onValueChange = jest.fn();
  const children = [1, 5].map((value) =>
    React.createElement(PickerItem, { key: value, label: String(value), value })
  );
  const options = { selectedValue: 5, children, onValueChange };
  const wheelTree = mount(React.createElement(Picker, { ...options, appearance: 'wheel' }));
  const wheel = wheelTree.root.findByType('ExpoUI_Control');
  expect(wheel.props).toMatchObject({ kind: 'wheel', choices: ['1', '5'], value: 1 });
  const controlTree = mount(React.createElement(Picker, options));
  const control = controlTree.root.findByType('ExpoUI_Control');
  expect(control.props).toMatchObject({ kind: 'picker', choices: ['1', '5'], value: 1 });
  control.props.onValueChange({ nativeEvent: 0 });
  control.props.onValueChange({ nativeEvent: 2 });
  const disabledTree = mount(React.createElement(Picker, { ...options, enabled: false }));
  disabledTree.root.findByType('ExpoUI_Control').props.onValueChange({ nativeEvent: 1 });
  expect(onValueChange.mock.calls).toEqual([[1]]);
  unmount(wheelTree);
  unmount(controlTree);
  unmount(disabledTree);
});

it('reports expansion and hides collapsed content', () => {
  const onOpenChange = jest.fn();
  const tree = mount(
    React.createElement(Collapsible, { isOpen: false, onOpenChange, label: '详情' }, 'detail')
  );
  tree.root.findByType('Pressable').props.onPress();
  expect(onOpenChange).toHaveBeenCalledWith(true);
  expect(tree.toJSON().children.length).toBe(1);
  unmount(tree);
});

it('respects sheet dismissal controls and fractional height via native bindSheet', () => {
  const onDismiss = jest.fn();
  const tree = mount(
    React.createElement(BottomSheet, {
      isPresented: true,
      snapPoints: [{ fraction: 0.3 }],
      onDismiss,
      shouldDismissOnBackPress: false,
      shouldDismissOnClickOutside: false,
    })
  );
  const control = tree.root.findByType('ExpoUI_Control');
  expect(control.props).toMatchObject({
    kind: 'sheet',
    value: 1,
    detents: [0.3],
    fitToContents: false,
    dismissOnBack: false,
    dismissOnOutside: false,
    dismissOnSwipe: true,
  });
  const surface = tree.root.findByType('ExpoSurface');
  expect(surface.props.nativeID).toBe(control.props.slotId);
  expect(surface.props.style.height).toBe(240);
  control.props.onDismiss();
  expect(onDismiss).toHaveBeenCalledTimes(1);
  unmount(tree);
});

it('normalizes, clamps and deduplicates native sheet detents', () => {
  const tree = mount(
    React.createElement(BottomSheet, {
      isPresented: true,
      snapPoints: ['half', { height: 400 }, { fraction: 0.75 }, 'full', { height: 1000 }],
      onDismiss: jest.fn(),
    })
  );
  const control = tree.root.findByType('ExpoUI_Control');
  expect(control.props.detents).toEqual([0.5, 0.75, 1]);
  unmount(tree);
});

it('routes all universal Button variants including custom children through native Button', () => {
  const onPress = jest.fn();
  const tree = mount(
    React.createElement(
      Host,
      { seedColor: '#007aff', colorScheme: 'dark' },
      React.createElement(Button, { label: 'fill', onPress }),
      React.createElement(Button, { variant: 'outlined', label: 'out', onPress }),
      React.createElement(Button, { variant: 'text', label: 'txt', onPress }),
      React.createElement(
        Button,
        { variant: 'filled', onPress },
        React.createElement(UIText, null, 'custom')
      )
    )
  );
  const controls = tree.root.findAllByType('ExpoUI_Control');
  expect(controls.map((n) => n.props.variant)).toEqual(['filled', 'outlined', 'text', 'filled']);
  expect(controls[3].props.slotId).toBe(tree.root.findByType('ExpoSurface').props.nativeID);
  unmount(tree);
});

it('propagates Host seedColor, colorScheme, matchContents and onLayoutContent', () => {
  const onLayoutContent = jest.fn();
  const tree = mount(
    React.createElement(
      Host,
      { seedColor: '#007aff', colorScheme: 'dark', matchContents: true, onLayoutContent },
      React.createElement(UIText, null, 'hello'),
      React.createElement(Button, { label: 'go', onPress: jest.fn() }),
      React.createElement(Switch, { value: true, onValueChange: jest.fn(), label: 'on' }),
      React.createElement(Slider, { value: 0.5, onValueChange: jest.fn() })
    )
  );
  const hostView = tree.root.findAllByType('View')[0];
  expect(hostView.props.style).toEqual(
    expect.arrayContaining([{ alignSelf: 'flex-start' }])
  );
  hostView.props.onLayout({ nativeEvent: { layout: { width: 120, height: 80 } } });
  expect(onLayoutContent).toHaveBeenCalledWith({
    nativeEvent: { width: 120, height: 80 },
  });
  const textNode = tree.root.findByType('Text');
  expect(textNode.props.style).toEqual(expect.arrayContaining([{ color: '#ffffff' }]));
  const controls = tree.root.findAllByType('ExpoUI_Control');
  expect(controls.map((n) => n.props.kind)).toEqual(['button', 'switch', 'slider']);
  for (const node of controls) {
    expect(node.props.tint).toBe('#ffff0000');
  }
  expect(controls[1].props.trackTint).toBe('#ffffff');
  unmount(tree);
});

it('wires List onRefresh to RefreshControl and toggles refreshing state', async () => {
  let resolveRefresh;
  const onRefresh = jest.fn(
    () =>
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
  );
  const tree = mount(
    React.createElement(List, { onRefresh, testID: 'list' }, React.createElement('View', null))
  );
  const refresh = tree.root.findByType('ScrollView').props.refreshControl;
  expect(refresh.type).toBe('RefreshControl');
  expect(refresh.props.refreshing).toBe(false);
  React.act(() => {
    refresh.props.onRefresh();
  });
  expect(onRefresh).toHaveBeenCalledTimes(1);
  expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(true);
  await React.act(async () => {
    resolveRefresh();
    await Promise.resolve();
  });
  expect(tree.root.findByType('ScrollView').props.refreshControl.props.refreshing).toBe(false);
  unmount(tree);
});

it('renders ListItem string and element slots with custom colors', () => {
  const tree = mount(
    React.createElement(
      ListItem,
      {
        colors: {
          containerColor: '#eff6ff',
          contentColor: '#1e3a8a',
          leadingContentColor: '#2563eb',
          trailingContentColor: '#059669',
          supportingContentColor: '#4b5563',
        },
      },
      React.createElement(Leading, null, '★'),
      '标题',
      React.createElement(Supporting, null, '副标题'),
      React.createElement(Trailing, null, React.createElement('View', { testID: 'badge' }))
    )
  );
  const texts = tree.root.findAllByType('Text');
  expect(texts.map((t) => t.props.children)).toEqual(['★', '标题', '副标题']);
  expect(texts[0].props.style).toEqual(expect.arrayContaining([{ color: '#2563eb' }]));
  expect(texts[1].props.style).toEqual(expect.arrayContaining([{ color: '#1e3a8a' }]));
  expect(texts[2].props.style).toEqual(expect.arrayContaining([{ color: '#4b5563' }]));
  expect(tree.root.findByProps({ testID: 'badge' })).toBeTruthy();
  unmount(tree);
});

it('renders FieldGroup and FieldSection Header/Footer with disabled pointer events', () => {
  const tree = mount(
    React.createElement(
      FieldGroup,
      { disabled: true, testID: 'fg' },
      React.createElement(
        FieldSection,
        { testID: 'sec' },
        React.createElement(Header, null, React.createElement('Text', null, '头')),
        React.createElement('Text', null, '行一'),
        React.createElement('Text', null, '行二'),
        React.createElement(Footer, null, React.createElement('Text', null, '尾'))
      )
    )
  );
  const scroll = tree.root.findByType('ScrollView');
  expect(scroll.props.scrollEnabled).toBe(false);
  const disabledViews = tree.root.findAllByProps({ pointerEvents: 'none' });
  expect(disabledViews.length).toBeGreaterThanOrEqual(1);
  const sectionView = tree.root.findAllByProps({ testID: 'sec' }).find((n) => n.type === 'View');
  expect(sectionView.props.pointerEvents).toBe('auto');
  expect(tree.root.findAllByType('Text').map((t) => t.props.children)).toEqual([
    '头',
    '行一',
    '行二',
    '尾',
  ]);
  unmount(tree);
});
