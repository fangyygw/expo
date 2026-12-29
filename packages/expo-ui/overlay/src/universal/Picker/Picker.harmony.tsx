import { requireNativeView } from 'expo';
import { useHarmonyHostTheme } from '../HarmonyControls';
import { extractPickerItems } from './PickerItem';
import type { PickerItemValue, PickerProps } from './types';

const NativePicker = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');
export function Picker<T extends PickerItemValue>({
  appearance,
  selectedValue,
  onValueChange,
  enabled = true,
  children,
  testID,
}: PickerProps<T>) {
  const hostTheme = useHarmonyHostTheme();
  const items = extractPickerItems<T>(children);
  const selected = items.findIndex((item) => item.value === selectedValue);
  return (
    <NativePicker
      testID={testID}
      style={{ height: appearance === 'wheel' ? 156 : 44, width: '100%' }}
      kind={appearance === 'wheel' ? 'wheel' : 'picker'}
      disabled={!enabled || !items.length}
      value={selected >= 0 ? selected : -1}
      appearance={hostTheme?.colorScheme ?? undefined}
      label={items[selected]?.label ?? ''}
      choices={items.map((item) => item.label)}
      onValueChange={({ nativeEvent: index }: { nativeEvent: number }) => {
        if (enabled && items[index]) onValueChange(items[index].value);
      }}
    />
  );
}
