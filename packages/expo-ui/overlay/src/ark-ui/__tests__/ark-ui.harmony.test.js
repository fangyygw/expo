const React = require('react');
const renderer = require('react-test-renderer');

jest.mock('react-native', () => ({
  View: 'View',
  Image: { resolveAssetSource: (id) => ({ uri: `asset://${id}` }) },
  requireNativeComponent: (name) => name,
  StyleSheet: {
    create: (x) => x,
    flatten: (x) => x,
  },
  processColor: (c) => {
    if (c == null) return null;
    if (c === '#0a59f7') return 0xff0a59f7 | 0;
    if (c === '#ffffff') return 0xffffffff | 0;
    if (c === '#ff0000') return 0xffff0000 | 0;
    return 0xff112233 | 0;
  },
  useColorScheme: () => 'light',
}));
const mockShowToast = jest.fn(async () => true);
jest.mock('expo', () => ({
  requireNativeView: (module, view) => module + '_' + view,
  requireNativeModule: () => ({ showToast: mockShowToast }),
}));

const ArkUI = require('@expo/ui/ark-ui');
const Modifiers = require('@expo/ui/ark-ui/modifiers');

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

it('exports all 54 ArkUI component symbols, showToast, and all 26 modifiers via subpaths', () => {
  const expectedComponents = [
    'Host',
    'RNHostView',
    'Column',
    'Row',
    'Stack',
    'Scroll',
    'Blank',
    'Divider',
    'List',
    'ListItem',
    'ListItemGroup',
    'Text',
    'SymbolGlyph',
    'Image',
    'Button',
    'Toggle',
    'Checkbox',
    'Slider',
    'SegmentButton',
    'Select',
    'TextInput',
    'Search',
    'Progress',
    'LoadingProgress',
    'Sheet',
    'Menu',
    'Flex',
    'Grid',
    'GridItem',
    'Tabs',
    'TabContent',
    'Swiper',
    'Refresh',
    'Badge',
    'Marquee',
    'Gauge',
    'DataPanel',
    'QRCode',
    'TextArea',
    'Radio',
    'CheckboxGroup',
    'Chip',
    'ChipGroup',
    'Counter',
    'Rating',
    'TextPicker',
    'DatePicker',
    'TimePicker',
    'CalendarPicker',
    'Popup',
    'AlertDialog',
    'ActionSheet',
    'CustomDialog',
    'Toast',
    'showToast',
  ];
  for (const name of expectedComponents) {
    expect(typeof ArkUI[name]).toBe('function');
  }

  const expectedModifiers = [
    'width',
    'height',
    'size',
    'padding',
    'margin',
    'layoutWeight',
    'align',
    'alignSelf',
    'offset',
    'zIndex',
    'aspectRatio',
    'backgroundColor',
    'foregroundColor',
    'border',
    'borderRadius',
    'opacity',
    'shadow',
    'backdropBlur',
    'clip',
    'enabled',
    'visibility',
    'id',
    'animation',
    'onClick',
    'onAppear',
    'onDisappear',
  ];
  for (const name of expectedModifiers) {
    expect(typeof Modifiers[name]).toBe('function');
  }
});

it('serializes a nested single-tree ArkNode hierarchy with modifiers and dispatches events by nodeId', () => {
  const onBtnClick = jest.fn();
  const onModClick = jest.fn();
  const onToggle = jest.fn();
  const onSlider = jest.fn();

  const tree = mount(
    React.createElement(
      ArkUI.Host,
      { colorScheme: 'dark', layoutDirection: 'rtl', matchContents: true },
      React.createElement(
        ArkUI.Column,
        {
          space: 12,
          modifiers: [
            Modifiers.padding({ horizontal: 16, vertical: 8 }),
            Modifiers.backgroundColor('#0a59f7'),
            Modifiers.borderRadius(12),
            Modifiers.onClick(onModClick),
          ],
        },
        React.createElement(
          ArkUI.Row,
          { space: 8 },
          React.createElement(ArkUI.Text, { fontSize: 18, fontWeight: 'bold' }, 'Hello ', 57),
          React.createElement(ArkUI.Blank, { min: 12 }),
          React.createElement(ArkUI.Button, {
            label: 'Go',
            type: 'capsule',
            buttonStyle: 'emphasized',
            onClick: onBtnClick,
          })
        ),
        React.createElement(ArkUI.Toggle, { type: 'switch', isOn: true, onChange: onToggle }),
        React.createElement(ArkUI.Slider, {
          value: 40,
          min: 0,
          max: 100,
          step: 5,
          onChange: onSlider,
        })
      )
    )
  );

  const hostNative = tree.root.findByType('ExpoUI_ArkHost');
  expect(hostNative.props.colorScheme).toBe('dark');
  expect(hostNative.props.layoutDirection).toBe('rtl');
  expect(hostNative.props.matchContentsVertical).toBe(true);
  expect(hostNative.props.matchContentsHorizontal).toBe(true);

  const parsed = JSON.parse(hostNative.props.treeJson);
  expect(parsed.type).toBe('HostRoot');
  const col = parsed.children[0];
  expect(col.type).toBe('Column');
  expect(col.props.space).toBe(12);
  expect(col.modifiers).toEqual([
    { type: 'padding', top: 8, right: 16, bottom: 8, left: 16 },
    { type: 'backgroundColor', color: '#ff0a59f7' },
    { type: 'borderRadius', radius: 12 },
    { type: 'onClick' },
  ]);

  const row = col.children[0];
  expect(row.children.map((c) => c.type)).toEqual(['Text', 'Blank', 'Button']);
  expect(row.children[0].props.text).toBe('Hello 57');
  expect(row.children[1].props.minNum).toBe(12);
  const btn = row.children[2];
  expect(btn.props.label).toBe('Go');

  React.act(() => {
    hostNative.props.onArkEvent({ nativeEvent: { nodeId: btn.id, event: 'onClick', value: true } });
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: col.id, event: 'modifier:onClick', value: true },
    });
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: col.children[1].id, event: 'onChange', value: false },
    });
    hostNative.props.onArkEvent({
      nativeEvent: {
        nodeId: col.children[2].id,
        event: 'onChange',
        value: { value: 65, mode: 'end' },
      },
    });
  });

  expect(onBtnClick).toHaveBeenCalledTimes(1);
  expect(onModClick).toHaveBeenCalledTimes(1);
  expect(onToggle).toHaveBeenCalledWith(false);
  expect(onSlider).toHaveBeenCalledWith(65, 'end');
  unmount(tree);
});

it('serializes ListItemGroup, Sheet, Menu, RNHostView slot portals and Ref commands', () => {
  const inputRef = React.createRef();
  const listRef = React.createRef();
  const onChange = jest.fn();
  const onMenuSelect = jest.fn();

  const tree = mount(
    React.createElement(
      ArkUI.Host,
      { style: { height: 400 } },
      React.createElement(
        ArkUI.Column,
        { space: 8 },
        React.createElement(ArkUI.TextInput, {
          ref: inputRef,
          text: 'ABCDE',
          placeholder: 'Input',
          onChange,
        }),
        React.createElement(
          ArkUI.List,
          { ref: listRef, space: 6, sticky: 'header' },
          React.createElement(
            ArkUI.ListItemGroup,
            { header: React.createElement(ArkUI.Text, null, 'Group A') },
            React.createElement(ArkUI.ListItem, null, React.createElement(ArkUI.Text, null, 'Row 1'))
          )
        ),
        React.createElement(
          ArkUI.Sheet,
          {
            isPresented: true,
            title: 'Details',
            detents: ['medium', 'large'],
            content: React.createElement(ArkUI.Text, null, 'Sheet body'),
          },
          React.createElement(ArkUI.Button, { label: 'Anchor' })
        ),
        React.createElement(
          ArkUI.Menu,
          {
            title: 'Actions',
            items: [{ id: 'copy', title: 'Copy', labelInfo: 'Cmd+C' }],
            onSelect: onMenuSelect,
          },
          React.createElement(ArkUI.Button, { label: 'Open menu' })
        ),
        React.createElement(
          ArkUI.RNHostView,
          { matchContents: true },
          React.createElement('View', { testID: 'rn-child' })
        )
      )
    )
  );

  const hostNative = tree.root.findByType('ExpoUI_ArkHost');
  const surfaceSlots = tree.root.findAllByType('ExpoSurface');
  expect(surfaceSlots).toHaveLength(1);

  const rootNode = JSON.parse(hostNative.props.treeJson);
  const [inputNode, listNode, sheetNode, menuNode, rnHostNode] = rootNode.children;
  expect(listNode.children[0].type).toBe('ListItemGroup');
  expect(listNode.children[0].headerNode.props.text).toBe('Group A');
  expect(sheetNode.extraChildren[0].props.text).toBe('Sheet body');
  expect(menuNode.props.menuItems[0].id).toBe('copy');
  expect(rnHostNode.props.slotId).toBe(surfaceSlots[0].props.nativeID);

  expect(inputRef.current).toBeTruthy();
  expect(inputRef.current.isFocused()).toBe(false);

  React.act(() => {
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: inputNode.id, event: 'onFocus', value: true },
    });
  });
  expect(inputRef.current.isFocused()).toBe(true);

  const parseLastCmd = () => {
    const raw = JSON.parse(hostNative.props.commandJson);
    return Array.isArray(raw) ? raw[raw.length - 1] : raw;
  };

  React.act(() => {
    inputRef.current.focus();
    inputRef.current.setSelection(1, 4);
  });
  const batchedCmds = JSON.parse(hostNative.props.commandJson);
  expect(Array.isArray(batchedCmds)).toBe(true);
  expect(batchedCmds.slice(-2)).toMatchObject([
    { nodeId: inputNode.id, method: 'focus' },
    { nodeId: inputNode.id, method: 'setSelection', start: 1, end: 4 },
  ]);

  React.act(() => {
    inputRef.current.clear();
  });
  expect(onChange).toHaveBeenCalledWith('');
  expect(parseLastCmd()).toMatchObject({
    nodeId: inputNode.id,
    method: 'clear',
  });

  React.act(() => {
    listRef.current.scrollToIndex({ index: 2, animated: true, align: 'center' });
  });
  expect(parseLastCmd()).toMatchObject({
    nodeId: listNode.id,
    method: 'scrollToIndex',
    index: 2,
    animated: true,
    align: 'center',
  });

  React.act(() => {
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: menuNode.id, event: 'onSelect', value: 'copy' },
    });
  });
  expect(onMenuSelect).toHaveBeenCalledWith('copy');

  unmount(tree);
  expect(inputRef.current).toBeNull();
});

it('auto-wraps standalone ArkUI components rendered outside Host vertically without horizontal collapse', () => {
  const tree = mount(React.createElement(ArkUI.Button, { label: 'Solo' }));
  const hostNative = tree.root.findByType('ExpoUI_ArkHost');
  expect(hostNative.props.matchContentsVertical).toBe(true);
  expect(hostNative.props.matchContentsHorizontal).toBe(false);
  const parsed = JSON.parse(hostNative.props.treeJson);
  expect(parsed.children[0].type).toBe('Button');
  expect(parsed.children[0].props.label).toBe('Solo');
  unmount(tree);
});

it('preserves keyed Fragment IDs, ArkModifier.$type, and memoizes callback refs without looping', () => {
  expect(Modifiers.padding(8).$type).toBe('padding');
  expect(Modifiers.onClick(jest.fn()).$type).toBe('onClick');

  let refCalls = 0;
  function Demo() {
    const [, setTick] = React.useState(0);
    const cbRef = React.useCallback((h) => {
      if (h) refCalls += 1;
    }, []);
    return React.createElement(
      ArkUI.Host,
      { matchContents: { vertical: true } },
      React.createElement(
        React.Fragment,
        { key: 'a' },
        React.createElement(ArkUI.Text, { key: 't' }, 'A')
      ),
      React.createElement(
        React.Fragment,
        { key: 'b' },
        React.createElement(ArkUI.Text, { key: 't' }, 'B')
      ),
      React.createElement(ArkUI.TextInput, { ref: cbRef, text: 'hi' }),
      React.createElement(ArkUI.Button, { label: 'bump', onClick: () => setTick((n) => n + 1) })
    );
  }
  const tree = mount(React.createElement(Demo));
  const hostNative = tree.root.findByType('ExpoUI_ArkHost');
  const root = JSON.parse(hostNative.props.treeJson);
  expect(root.children[0].id).not.toBe(root.children[1].id);
  expect(refCalls).toBe(1);
  // Trigger re-render: memoized callback ref should NOT be re-invoked with a new handle.
  React.act(() => {
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: root.children[3].id, event: 'onClick', value: true },
    });
  });
  expect(refCalls).toBe(1);
  unmount(tree);
});

it('serializes Phase 2 containers, data visualization, pickers, dialogs, refs and showToast', async () => {
  const tabsRef = React.createRef();
  const swiperRef = React.createRef();
  const textAreaRef = React.createRef();
  const onTabChange = jest.fn();
  const onDialogAction = jest.fn();
  const onPrimaryClick = jest.fn();
  const onSheetSelect = jest.fn();
  const onTimeChange = jest.fn();

  const tree = mount(
    React.createElement(
      ArkUI.Host,
      { style: { height: 600 } },
      React.createElement(
        ArkUI.Column,
        { space: 8 },
        React.createElement(
          ArkUI.Flex,
          { direction: 'row', wrap: 'wrap', space: { main: 8, cross: 6 } },
          React.createElement(ArkUI.Chip, { label: 'HarmonyOS', activated: true, allowClose: true })
        ),
        React.createElement(
          ArkUI.Grid,
          { columnsTemplate: '1fr 1fr', columnsGap: 8, rowsGap: 8 },
          React.createElement(
            ArkUI.GridItem,
            { columnStart: 0, columnEnd: 1 },
            React.createElement(ArkUI.QRCode, { value: 'https://expo.dev', color: '#0a59f7' })
          )
        ),
        React.createElement(
          ArkUI.Tabs,
          { ref: tabsRef, index: 1, onChange: onTabChange },
          React.createElement(
            ArkUI.TabContent,
            { tabBar: 'Tab A' },
            React.createElement(ArkUI.Gauge, {
              value: 72,
              colors: [
                { color: '#0a59f7', weight: 1 },
                { color: '#ff0000', weight: 1 },
              ],
            })
          ),
          React.createElement(
            ArkUI.TabContent,
            { tabBar: React.createElement(ArkUI.Text, null, 'Custom Tab') },
            React.createElement(ArkUI.DataPanel, { values: [30, 40], type: 'line' })
          )
        ),
        React.createElement(
          ArkUI.Swiper,
          { ref: swiperRef, index: 0, loop: true },
          React.createElement(ArkUI.Text, null, 'Slide 1'),
          React.createElement(ArkUI.Text, null, 'Slide 2')
        ),
        React.createElement(ArkUI.TextArea, {
          ref: textAreaRef,
          text: 'Hello',
          maxLength: 100,
          showCounter: true,
        }),
        React.createElement(ArkUI.TimePicker, {
          selected: new Date(2026, 0, 1, 9, 30, 0),
          onChange: onTimeChange,
        }),
        React.createElement(ArkUI.AlertDialog, {
          isPresented: true,
          title: 'Confirm',
          message: 'Proceed?',
          primaryButton: { value: 'Cancel', actionId: 'cancel', onClick: onPrimaryClick },
          secondaryButton: { value: 'OK', actionId: 'ok' },
          onAction: onDialogAction,
        }),
        React.createElement(ArkUI.ActionSheet, {
          isPresented: true,
          title: 'Choose',
          sheets: [{ id: 'share', title: 'Share', onSelect: onSheetSelect }],
        }),
        React.createElement(
          ArkUI.CustomDialog,
          { isPresented: true, width: '85%', cornerRadius: 20 },
          React.createElement(ArkUI.Text, null, 'Dialog Content')
        ),
        React.createElement(ArkUI.Toast, { trigger: 1, message: 'Saved' })
      )
    )
  );

  const hostNative = tree.root.findByType('ExpoUI_ArkHost');
  const root = JSON.parse(hostNative.props.treeJson);
  const [flexNode, gridNode, tabsNode, swiperNode, textAreaNode, timeNode, alertNode, sheetNode, customDialogNode, toastNode] =
    root.children;

  expect(flexNode.props.flexWrap).toBe('wrap');
  expect(flexNode.props.mainSpace).toBe(8);
  expect(gridNode.props.columnsTemplate).toBe('1fr 1fr');
  expect(tabsNode.children[0].props.tabTitle).toBe('Tab A');
  expect(tabsNode.children[1].headerNode.props.text).toBe('Custom Tab');
  expect(customDialogNode.extraChildren[0].props.text).toBe('Dialog Content');
  expect(customDialogNode.props.dialogWidthStr).toBe('85%');
  expect(toastNode.props.toastTrigger).toBe(1);

  const parseLastCmd = () => {
    const raw = JSON.parse(hostNative.props.commandJson);
    return Array.isArray(raw) ? raw[raw.length - 1] : raw;
  };

  React.act(() => {
    tabsRef.current.changeIndex(0);
  });
  expect(parseLastCmd()).toMatchObject({
    nodeId: tabsNode.id,
    method: 'changeIndex',
    index: 0,
  });

  React.act(() => {
    swiperRef.current.showNext();
  });
  expect(parseLastCmd()).toMatchObject({
    nodeId: swiperNode.id,
    method: 'showNext',
  });

  React.act(() => {
    textAreaRef.current.focus();
  });
  expect(parseLastCmd()).toMatchObject({
    nodeId: textAreaNode.id,
    method: 'focus',
  });

  React.act(() => {
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: tabsNode.id, event: 'onChange', value: 1 },
    });
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: alertNode.id, event: 'onAction', value: 'cancel' },
    });
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: sheetNode.id, event: 'onSelect', value: 'share' },
    });
    hostNative.props.onArkEvent({
      nativeEvent: {
        nodeId: timeNode.id,
        event: 'onChange',
        value: { hour: 10, minute: 45, second: 0, timestamp: 1767264300000 },
      },
    });
  });

  expect(onTabChange).toHaveBeenCalledWith(1);
  expect(onPrimaryClick).toHaveBeenCalledTimes(1);
  expect(onDialogAction).toHaveBeenCalledWith('cancel');
  expect(onSheetSelect).toHaveBeenCalledTimes(1);
  expect(onTimeChange).toHaveBeenCalledWith(
    expect.objectContaining({ hour: 10, minute: 45, second: 0 })
  );

  mockShowToast.mockClear();
  await ArkUI.showToast({ message: 'Hello Toast', duration: 1500, backgroundColor: '#0a59f7' });
  expect(mockShowToast).toHaveBeenCalledWith({
    message: 'Hello Toast',
    duration: 1500,
    backgroundColor: '#ff0a59f7',
  });

  unmount(tree);
});

it('delivers modifier onDisappear event even after the child node unmounts from the Host tree', () => {
  const onDisappear = jest.fn();
  function Demo({ show }) {
    return React.createElement(
      ArkUI.Host,
      { matchContents: { vertical: true } },
      show
        ? React.createElement(
            ArkUI.Row,
            { modifiers: [Modifiers.onDisappear(onDisappear)] },
            React.createElement(ArkUI.Text, null, 'Temp')
          )
        : null
    );
  }
  const tree = mount(React.createElement(Demo, { show: true }));
  const hostNative = tree.root.findByType('ExpoUI_ArkHost');
  const rowId = JSON.parse(hostNative.props.treeJson).children[0].id;
  // Unmount the Row before native onDisAppear fires asynchronously.
  React.act(() => {
    tree.update(React.createElement(Demo, { show: false }));
  });
  React.act(() => {
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: rowId, event: 'modifier:onDisappear', value: true },
    });
  });
  expect(onDisappear).toHaveBeenCalledTimes(1);
  // One-shot cleanup: duplicate events do not double-fire.
  React.act(() => {
    hostNative.props.onArkEvent({
      nativeEvent: { nodeId: rowId, event: 'modifier:onDisappear', value: true },
    });
  });
  expect(onDisappear).toHaveBeenCalledTimes(1);
  unmount(tree);
});
