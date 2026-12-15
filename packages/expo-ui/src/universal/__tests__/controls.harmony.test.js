const React = require('react');
jest.mock('react-native', () => ({
  View: 'View',
  Pressable: 'Pressable',
  Image: 'Image',
  Text: 'Text',
  Modal: 'Modal',
  processColor: () => -65536,
  useWindowDimensions: () => ({ height: 800 }),
  useColorScheme: () => 'light',
}));
jest.mock('expo', () => ({ requireNativeView: (module, view) => module + '_' + view }));
jest.mock('../hooks', () => ({ useUniversalLifecycle: jest.fn() }));

const { Icon } = require('../Icon/index.harmony');
const { Picker } = require('../Picker/Picker.harmony');
const { PickerItem } = require('../Picker/PickerItem');
const { Collapsible } = require('../Collapsible/index.harmony');
const { BottomSheet } = require('../BottomSheet/index.harmony');

it('binds a HarmonyOS system symbol, size and ARGB tint to the native control', () => {
  const name = Icon.select({ ios: 'heart.fill', android: 4, harmony: 'star_fill' });
  const icon = Icon({ name, size: 30, color: 'red' }).props.children;
  expect(icon.type).toBe('ExpoUI_Control');
  expect(icon.props).toMatchObject({
    kind: 'icon',
    glyph: 'star_fill',
    iconSize: 30,
    tint: '#ffff0000',
  });
  expect(Icon({ name: 'house.fill' }).props.children.props.glyph).toBe('house_fill');
  expect(Icon({ name: { harmony: { uri: 'file:///icon.png' } } }).props.children.type).toBe(
    'Image'
  );
});

it('maps Picker indices to typed values and rejects invalid or disabled events', () => {
  const onValueChange = jest.fn();
  const children = [1, 5].map((value) =>
    React.createElement(PickerItem, { key: value, label: String(value), value })
  );
  const options = { selectedValue: 5, children, onValueChange };
  const wheel = Picker({ ...options, appearance: 'wheel' });
  expect(wheel.props).toMatchObject({ kind: 'wheel', choices: ['1', '5'], value: 1 });
  const control = Picker(options);
  expect(control.props).toMatchObject({ kind: 'picker', choices: ['1', '5'], value: 1 });
  control.props.onValueChange({ nativeEvent: 0 });
  control.props.onValueChange({ nativeEvent: 2 });
  Picker({ ...options, enabled: false }).props.onValueChange({ nativeEvent: 1 });
  expect(onValueChange.mock.calls).toEqual([[1]]);
});

it('reports expansion and hides collapsed content', () => {
  const onOpenChange = jest.fn();
  const node = Collapsible({ isOpen: false, onOpenChange, children: 'detail' });
  node.props.children[0].props.onPress();
  expect(onOpenChange).toHaveBeenCalledWith(true);
  expect(node.props.children[1]).toBe(false);
});

it('respects sheet dismissal controls and fractional height', () => {
  const onDismiss = jest.fn();
  const sheet = BottomSheet({
    isPresented: true,
    snapPoints: [{ fraction: 0.3 }],
    onDismiss,
    shouldDismissOnBackPress: false,
    shouldDismissOnClickOutside: false,
  });
  sheet.props.onRequestClose();
  expect(onDismiss).not.toHaveBeenCalled();
  const [overlay, body] = sheet.props.children.props.children;
  expect(overlay.props.disabled).toBe(true);
  expect(body.props.style.height).toBe(240);
});

it('normalizes, clamps and deduplicates draggable sheet snap points', () => {
  const sheet = BottomSheet({
    isPresented: true,
    snapPoints: ['half', { height: 400 }, { fraction: 0.75 }, 'full', { height: 1000 }],
    onDismiss: jest.fn(),
  });
  expect(sheet.props.stops).toEqual([400, 600, 800]);
});
