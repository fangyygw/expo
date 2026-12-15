import { requireNativeView } from 'expo';
import { extractPickerItems } from './PickerItem';
import type { PickerItemValue, PickerProps } from './types';

const NativePicker = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');
export function Picker<T extends PickerItemValue>({
  selectedValue,
  onValueChange,
  enabled = true,
  children,
  testID,
}: PickerProps<T>) {
  const items = extractPickerItems<T>(children);
  const selected = items.findIndex((item) => item.value === selectedValue);
  return (
    <NativePicker
      testID={testID}
      style={{ height: 44, width: '100%' }}
      kind="picker"
      disabled={!enabled || !items.length}
      value={selected}
      label={items[selected]?.label ?? ''}
      choices={items.map((item) => item.label)}
      onValueChange={({ nativeEvent: index }: { nativeEvent: number }) => {
        if (enabled && items[index]) onValueChange(items[index].value);
      }}
    />
  );
}
