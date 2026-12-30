const React = require('react');
const renderer = require('react-test-renderer');

jest.mock('react-native', () => ({
  View: 'View',
  Pressable: 'Pressable',
  Image: { resolveAssetSource: (id) => ({ uri: `asset://${id}` }) },
  Text: 'Text',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  RefreshControl: 'RefreshControl',
  Modal: 'Modal',
  requireNativeComponent: (name) => name,
  StyleSheet: {
    create: (x) => x,
    hairlineWidth: 1,
    flatten: (x) => (Array.isArray(x) ? Object.assign({}, ...x.filter(Boolean)) : x),
    absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  },
  processColor: (c) => {
    if (c == null) return null;
    if (c === 'red') return 0xffff0000 | 0;
    if (c === '#007aff') return 0xff007aff | 0;
    if (c === '#ffffff') return 0xffffffff | 0;
    if (c === '#2563eb') return 0xff2563eb | 0;
    if (c === '#1e3a8a') return 0xff1e3a8a | 0;
    if (c === '#4b5563') return 0xff4b5563 | 0;
    if (c === '#eff6ff') return 0xffeff6ff | 0;
    return 0xff112233 | 0;
  },
  useWindowDimensions: () => ({ width: 400, height: 800 }),
  useColorScheme: () => 'light',
}));
jest.mock('expo', () => ({
  requireNativeView: (module, view) => module + '_' + view,
  requireNativeModule: () => ({ showToast: jest.fn(async () => true) }),
}));
jest.mock('../hooks', () => ({ useUniversalLifecycle: jest.fn() }));

const {
  Host,
  Column,
  Row,
  Button,
  Switch,
  Checkbox,
  Slider,
  ScrollView,
  Text: UIText,
} = require('../HarmonyControls');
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
const { TextInput } = require('../TextInput/index.harmony');
const { RNHostView } = require('../RNHostView/index.harmony');
const { Spacer } = require('../Spacer');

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

function findNodes(node, predicate, out = []) {
  if (!node) return out;
  if (predicate(node)) out.push(node);
  for (const child of node.children || []) findNodes(child, predicate, out);
  for (const child of node.extraChildren || []) findNodes(child, predicate, out);
  if (node.headerNode) findNodes(node.headerNode, predicate, out);
  if (node.footerNode) findNodes(node.footerNode, predicate, out);
  return out;
}

function getArkTree(tree) {
  const host = tree.root.findByType('ExpoUI_ArkHost');
  return { host, root: JSON.parse(host.props.treeJson) };
}

it('binds a HarmonyOS system symbol, size and ARGB tint via ArkUI SymbolGlyph and Image', () => {
  const name = Icon.select({ ios: 'heart.fill', android: 4, harmony: 'star_fill' });
  const tree = mount(React.createElement(Icon, { name, size: 30, color: 'red' }));
  const { root } = getArkTree(tree);
  const sym = findNodes(root, (n) => n.type === 'SymbolGlyph')[0];
  expect(sym.props).toMatchObject({
    name: 'star_fill',
    fontSize: 30,
    fontColor: '#ffff0000',
  });

  const aliasTree = mount(React.createElement(Icon, { name: 'house.fill' }));
  const aliasSym = findNodes(getArkTree(aliasTree).root, (n) => n.type === 'SymbolGlyph')[0];
  expect(aliasSym.props.name).toBe('house_fill');

  const imageTree = mount(
    React.createElement(Icon, { name: { harmony: { uri: 'file:///icon.png' } } })
  );
  const img = findNodes(getArkTree(imageTree).root, (n) => n.type === 'Image')[0];
  expect(img.props.source).toBe('file:///icon.png');

  unmount(tree);
  unmount(aliasTree);
  unmount(imageTree);
});

it('maps Picker wheel/menu through ArkUI TextPicker/Select and ignores invalid or disabled events', () => {
  const onValueChange = jest.fn();
  const children = [1, 5].map((value) =>
    React.createElement(PickerItem, { key: value, label: String(value), value })
  );
  const options = { selectedValue: 5, children, onValueChange };

  const wheelTree = mount(React.createElement(Picker, { ...options, appearance: 'wheel' }));
  const wheelNode = findNodes(getArkTree(wheelTree).root, (n) => n.type === 'TextPicker')[0];
  expect(wheelNode.props).toMatchObject({ pickerRange: ['1', '5'], selectedIndex: 1 });

  const menuTree = mount(React.createElement(Picker, options));
  const { host: menuHost, root: menuRoot } = getArkTree(menuTree);
  const selectNode = findNodes(menuRoot, (n) => n.type === 'Select')[0];
  expect(selectNode.props.selectOptions).toEqual([{ value: '1' }, { value: '5' }]);
  expect(selectNode.props.selectedIndex).toBe(1);

  React.act(() => {
    menuHost.props.onArkEvent({
      nativeEvent: { nodeId: selectNode.id, event: 'onSelect', value: { index: 0, value: '1' } },
    });
    menuHost.props.onArkEvent({
      nativeEvent: { nodeId: selectNode.id, event: 'onSelect', value: { index: 2, value: '' } },
    });
  });

  const disabledTree = mount(React.createElement(Picker, { ...options, enabled: false }));
  const { host: disabledHost, root: disabledRoot } = getArkTree(disabledTree);
  const disabledSelect = findNodes(disabledRoot, (n) => n.type === 'Select')[0];
  React.act(() => {
    disabledHost.props.onArkEvent({
      nativeEvent: { nodeId: disabledSelect.id, event: 'onSelect', value: { index: 1, value: '5' } },
    });
  });

  expect(onValueChange.mock.calls).toEqual([[1]]);
  unmount(wheelTree);
  unmount(menuTree);
  unmount(disabledTree);
});

it('renders Collapsible via ArkUI Column/Row and toggles expansion on header click', () => {
  const onOpenChange = jest.fn();
  const tree = mount(
    React.createElement(Collapsible, { isOpen: false, onOpenChange, label: '详情' }, 'detail')
  );
  const { host, root } = getArkTree(tree);
  const col = findNodes(root, (n) => n.type === 'Column')[0];
  expect(col.children).toHaveLength(1);
  const headerRow = col.children[0];
  expect(headerRow.type).toBe('Row');
  React.act(() => {
    host.props.onArkEvent({
      nativeEvent: { nodeId: headerRow.id, event: 'modifier:onClick', value: true },
    });
  });
  expect(onOpenChange).toHaveBeenCalledWith(true);
  unmount(tree);
});

it('routes BottomSheet through ArkUI Sheet with normalized detents and dismiss controls', () => {
  const onDismiss = jest.fn();
  const tree = mount(
    React.createElement(
      BottomSheet,
      {
        isPresented: true,
        snapPoints: [{ fraction: 0.3 }],
        onDismiss,
        shouldDismissOnBackPress: false,
        shouldDismissOnClickOutside: false,
      },
      React.createElement('View', { testID: 'sheet-body' })
    )
  );
  const { host, root } = getArkTree(tree);
  const sheet = findNodes(root, (n) => n.type === 'Sheet')[0];
  expect(sheet.props).toMatchObject({
    isPresented: true,
    detents: ['num'],
    detentNums: [0.3],
    dismissOnBack: false,
    dismissOnOutside: false,
    showClose: false,
  });
  const surface = tree.root.findByType('ExpoSurface');
  const rnHost = findNodes(sheet, (n) => n.type === 'RNHostView')[0];
  expect(rnHost.props.slotId).toBe(surface.props.nativeID);

  React.act(() => {
    host.props.onArkEvent({ nativeEvent: { nodeId: sheet.id, event: 'onDismiss', value: true } });
  });
  expect(onDismiss).toHaveBeenCalledTimes(1);
  unmount(tree);

  const multiTree = mount(
    React.createElement(BottomSheet, {
      isPresented: true,
      snapPoints: ['half', { height: 400 }, { fraction: 0.75 }, 'full', { height: 1000 }],
      onDismiss: jest.fn(),
    })
  );
  const multiSheet = findNodes(getArkTree(multiTree).root, (n) => n.type === 'Sheet')[0];
  expect(multiSheet.props.detents).toEqual(['medium', 'num', 'num']);
  expect(multiSheet.props.detentNums).toEqual([0, 0.75, 1000]);
  unmount(multiTree);
});

it('collapses all universal components inside Host into a single native ArkHost tree', () => {
  const onPress = jest.fn();
  const onLayoutContent = jest.fn();
  const tree = mount(
    React.createElement(
      Host,
      {
        seedColor: '#007aff',
        colorScheme: 'dark',
        layoutDirection: 'rightToLeft',
        matchContents: true,
        onLayoutContent,
      },
      React.createElement(
        Column,
        { spacing: 8 },
        React.createElement(UIText, null, 'hello'),
        React.createElement(
          Row,
          { alignment: 'center', spacing: 6 },
          React.createElement(Button, { label: 'fill', onPress }),
          React.createElement(Spacer, { flexible: true }),
          React.createElement(Button, { variant: 'outlined', label: 'out', onPress }),
          React.createElement(Button, { variant: 'text', label: 'txt', onPress }),
          React.createElement(
            Button,
            { variant: 'filled', onPress },
            React.createElement(UIText, null, 'custom')
          )
        ),
        React.createElement(Switch, { value: true, onValueChange: jest.fn(), label: 'on' }),
        React.createElement(Checkbox, { value: true, onValueChange: jest.fn(), label: 'ok' }),
        React.createElement(Slider, { value: 0.5, onValueChange: jest.fn() }),
        React.createElement(
          ScrollView,
          { direction: 'horizontal' },
          React.createElement(UIText, null, 'scroll')
        ),
        React.createElement(
          RNHostView,
          { matchContents: true },
          React.createElement('View', { testID: 'rn-slot' })
        )
      )
    )
  );

  // Entire universal hierarchy renders inside ONE ExpoUI_ArkHost!
  expect(tree.root.findAllByType('ExpoUI_ArkHost')).toHaveLength(1);
  // Only the explicit RNHostView produces an ExpoSurface slot.
  expect(tree.root.findAllByType('ExpoSurface')).toHaveLength(1);

  const { host, root } = getArkTree(tree);
  expect(host.props.colorScheme).toBe('dark');
  expect(host.props.layoutDirection).toBe('rtl');
  expect(host.props.matchContentsVertical).toBe(true);

  React.act(() => {
    host.props.onLayoutContent({ nativeEvent: { width: 120, height: 80 } });
  });
  expect(onLayoutContent).toHaveBeenCalledWith({
    nativeEvent: { width: 120, height: 80 },
  });

  const buttons = findNodes(root, (n) => n.type === 'Button');
  expect(buttons.map((b) => b.props.buttonStyle)).toEqual([
    'emphasized',
    'normal',
    'textual',
    'emphasized',
  ]);
  expect(buttons[3].children[0].type).toBe('Text');
  expect(buttons[3].children[0].props.text).toBe('custom');
  expect(buttons[3].children[0].props.fontColor).toBe('#ffffffff');

  expect(findNodes(root, (n) => n.type === 'Blank')).toHaveLength(1);
  expect(findNodes(root, (n) => n.type === 'Toggle')[0].props.selectedColor).toBe('#ff007aff');
  expect(findNodes(root, (n) => n.type === 'Checkbox')[0].props.selectedColor).toBe('#ff007aff');
  expect(findNodes(root, (n) => n.type === 'Slider')[0].props.selectedColor).toBe('#ff007aff');
  expect(findNodes(root, (n) => n.type === 'Scroll')[0].props.scrollable).toBe('horizontal');
  unmount(tree);
});

it('wires List onRefresh through ArkUI Refresh + List and toggles refreshing state', async () => {
  let resolveRefresh;
  const onRefresh = jest.fn(
    () =>
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
  );
  const tree = mount(
    React.createElement(
      Host,
      { style: { height: 200 } },
      React.createElement(List, { onRefresh, testID: 'list' }, React.createElement(UIText, null, 'Row'))
    )
  );
  const { host, root } = getArkTree(tree);
  const refresh = findNodes(root, (n) => n.type === 'Refresh')[0];
  expect(refresh.props.refreshing).toBe(false);
  expect(findNodes(refresh, (n) => n.type === 'List')).toHaveLength(1);

  React.act(() => {
    host.props.onArkEvent({
      nativeEvent: { nodeId: refresh.id, event: 'onRefreshing', value: true },
    });
  });
  expect(onRefresh).toHaveBeenCalledTimes(1);
  expect(findNodes(getArkTree(tree).root, (n) => n.type === 'Refresh')[0].props.refreshing).toBe(
    true
  );

  await React.act(async () => {
    resolveRefresh();
    await Promise.resolve();
  });
  expect(findNodes(getArkTree(tree).root, (n) => n.type === 'Refresh')[0].props.refreshing).toBe(
    false
  );
  unmount(tree);
});

it('renders ListItem slots with custom colors and FieldGroup/FieldSection via ArkUI nodes', () => {
  const tree = mount(
    React.createElement(
      Host,
      { matchContents: { vertical: true } },
      React.createElement(
        ListItem,
        {
          colors: {
            containerColor: '#eff6ff',
            contentColor: '#1e3a8a',
            leadingContentColor: '#2563eb',
            trailingContentColor: '#007aff',
            supportingContentColor: '#4b5563',
          },
        },
        React.createElement(Leading, null, '★'),
        '标题',
        React.createElement(Supporting, null, '副标题'),
        React.createElement(Trailing, null, React.createElement('View', { testID: 'badge' }))
      ),
      React.createElement(
        FieldGroup,
        { disabled: true, testID: 'fg' },
        React.createElement(
          FieldSection,
          { testID: 'sec' },
          React.createElement(Header, null, React.createElement(UIText, null, '头')),
          React.createElement(UIText, null, '行一'),
          React.createElement(UIText, null, '行二'),
          React.createElement(Footer, null, React.createElement(UIText, null, '尾'))
        )
      )
    )
  );

  const { root } = getArkTree(tree);
  const texts = findNodes(root, (n) => n.type === 'Text');
  expect(texts.map((t) => t.props.text)).toEqual(['★', '标题', '副标题', '头', '行一', '行二', '尾']);
  expect(texts[0].props.fontColor).toBe('#ff2563eb');
  expect(texts[1].props.fontColor).toBe('#ff1e3a8a');
  expect(texts[2].props.fontColor).toBe('#ff4b5563');
  // Inside matchContents={{ vertical: true }}, FieldGroup avoids nested vertical Scroll.
  expect(findNodes(root, (n) => n.type === 'Scroll')).toHaveLength(0);
  expect(findNodes(root, (n) => n.type === 'Divider')).toHaveLength(1);
  unmount(tree);

  // Inside fixed-height Host, FieldGroup renders scrollable ArkScroll with disabled state wired.
  const fixedTree = mount(
    React.createElement(
      Host,
      { style: { height: 260 } },
      React.createElement(
        FieldGroup,
        { disabled: true, testID: 'fg-fixed' },
        React.createElement(
          FieldSection,
          { testID: 'sec-fixed' },
          React.createElement(UIText, null, '行一'),
          React.createElement(UIText, null, '行二')
        )
      )
    )
  );
  const fgScroll = findNodes(getArkTree(fixedTree).root, (n) => n.type === 'Scroll')[0];
  expect(fgScroll.props.enableScrollInteraction).toBe(false);
  expect(findNodes(fgScroll, (n) => n.type === 'Divider')).toHaveLength(1);
  unmount(fixedTree);
});

it('bridges universal TextInput ObservableState, selection and Ref commands through ArkUI TextInput', () => {
  const ref = React.createRef();
  const state = { value: 'ABCDE', get() { return this.value; }, set(v) { this.value = v; } };
  const selection = {
    value: { start: 0, end: 0 },
    get() { return this.value; },
    set(v) { this.value = v; },
  };
  const tree = mount(
    React.createElement(
      Host,
      { matchContents: { vertical: true } },
      React.createElement(TextInput, { ref, value: state, selection, placeholder: '输入' })
    )
  );
  const { host, root } = getArkTree(tree);
  const inputNode = findNodes(root, (n) => n.type === 'TextInput')[0];
  expect(inputNode.props.text).toBe('ABCDE');
  expect(ref.current).toBeTruthy();

  React.act(() => {
    host.props.onArkEvent({ nativeEvent: { nodeId: inputNode.id, event: 'onFocus', value: true } });
  });
  expect(ref.current.isFocused()).toBe(true);

  React.act(() => {
    ref.current.setSelection(1, 3);
    host.props.onArkEvent({
      nativeEvent: { nodeId: inputNode.id, event: 'onSelectionChange', value: { start: 1, end: 3 } },
    });
  });
  expect(selection.get()).toEqual({ start: 1, end: 3 });

  React.act(() => {
    ref.current.clear();
  });
  expect(state.get()).toBe('');
  unmount(tree);
});

it('handles Checkbox single-fire, ListItem interpolated headline, Text ellipsis, Button children, and single-tree BottomSheet', () => {
  const onCheck = jest.fn();
  const { BottomSheet } = require('../BottomSheet/index.harmony');
  const tree = mount(
    React.createElement(
      Host,
      { matchContents: { vertical: true }, seedColor: '#007aff' },
      React.createElement(Checkbox, { value: false, onValueChange: onCheck, label: 'Agree' }),
      React.createElement(ListItem, null, 'Item ', 42),
      React.createElement(UIText, { numberOfLines: 2 }, 'Long text'),
      React.createElement(Button, { label: 'Fallback', onPress: jest.fn() }, false),
      React.createElement(Button, { onPress: jest.fn() }, 'Count: ', 7),
      React.createElement(BottomSheet, { isPresented: false, onDismiss: jest.fn() }, 'Sheet Body')
    )
  );
  // Nested BottomSheet expands directly into the same ArkHost with ZERO RNHostView slots.
  expect(tree.root.findAllByType('ExpoUI_ArkHost')).toHaveLength(1);
  expect(tree.root.findAllByType('ExpoSurface')).toHaveLength(0);

  const { host, root } = getArkTree(tree);
  // Checkbox Row must NOT have onClick; only label Text has onClick (prevents double onValueChange).
  const checkboxNode = findNodes(root, (n) => n.type === 'Checkbox')[0];
  const rows = findNodes(root, (n) => n.type === 'Row');
  expect(rows[0].modifiers.some((m) => m.type === 'onClick')).toBe(false);
  React.act(() => {
    host.props.onArkEvent({
      nativeEvent: { nodeId: checkboxNode.id, event: 'onChange', value: true },
    });
  });
  expect(onCheck).toHaveBeenCalledTimes(1);

  // ListItem interpolated headline merges 'Item ' + 42 into ONE single Text node.
  const allTexts = findNodes(root, (n) => n.type === 'Text');
  expect(allTexts.some((t) => t.props.text === 'Item 42')).toBe(true);
  // Text numberOfLines sets textOverflow = 'ellipsis'.
  const clippedText = allTexts.find((t) => t.props.text === 'Long text');
  expect(clippedText.props.maxLines).toBe(2);
  expect(clippedText.props.textOverflow).toBe('ellipsis');
  // Buttons handle boolean false child (falls back to label) and interpolated pure text.
  const btns = findNodes(root, (n) => n.type === 'Button');
  expect(btns[0].props.label).toBe('Fallback');
  expect(btns[1].props.label).toBe('Count: 7');
  // BottomSheet expanded natively as Sheet.
  expect(findNodes(root, (n) => n.type === 'Sheet')).toHaveLength(1);
  unmount(tree);
});
