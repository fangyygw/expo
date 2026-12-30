import { requireNativeView } from 'expo';
import { useImperativeHandle, useState, type ComponentType } from 'react';
import { useColorScheme } from 'react-native';

import {
  extractPickerItems,
  PickerItem,
  type PickerItemProps,
  type PickerItemValue,
  type PickerProps,
} from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

export function Picker<T extends PickerItemValue>({
  ref,
  children,
  enabled = true,
  selectedValue,
  onValueChange,
  testID,
  style,
}: PickerProps<T>) {
  const scheme = useColorScheme();
  const items = extractPickerItems<T>(children);
  const [openGen, setOpenGen] = useState(0);
  const [closeGen, setCloseGen] = useState(0);
  const [syncGen, setSyncGen] = useState(0);
  const selected = items.findIndex((item) => Object.is(item.value, selectedValue));
  const disabled = !enabled || !items.length;
  const disabledIndices = items
    .map((item, idx) => (item.enabled === false ? idx : -1))
    .filter((idx) => idx >= 0);
  const focus = () => {
    if (!disabled) setOpenGen((gen) => gen + 1);
  };
  const blur = () => setCloseGen((gen) => gen + 1);
  useImperativeHandle(ref, () => ({ focus, blur }), [disabled]);
  return (
    <Control
      kind="picker"
      testID={testID}
      disabled={disabled}
      choices={items.map((item) => item.label)}
      disabledIndices={disabledIndices}
      value={selected >= 0 ? selected : 0}
      label={items[selected]?.label ?? (selectedValue === undefined ? (items[0]?.label ?? '') : '')}
      openGeneration={openGen}
      closeGeneration={closeGen}
      syncGeneration={syncGen}
      appearance={scheme ?? undefined}
      style={[{ minHeight: 44, width: '100%' }, style]}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
        if (disabled || !Number.isInteger(nativeEvent)) return;
        const item = items[nativeEvent];
        if (!item || item.enabled === false) {
          setSyncGen((g) => g + 1);
          return;
        }
        if (nativeEvent !== selected) onValueChange?.(item.value, nativeEvent);
      }}
    />
  );
}
Picker.Item = PickerItem as ComponentType<PickerItemProps>;
