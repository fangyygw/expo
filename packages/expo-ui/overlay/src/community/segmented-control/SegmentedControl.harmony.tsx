import { requireNativeView } from 'expo';
import { processColor, useColorScheme, type ColorValue } from 'react-native';

import { buildChangeEvent, type SegmentedControlProps } from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

function toArgbHex(color?: ColorValue): string | undefined {
  if (color == null) return undefined;
  const processed = processColor(color);
  return typeof processed === 'number'
    ? '#' + (processed >>> 0).toString(16).padStart(8, '0')
    : undefined;
}

export function SegmentedControl({
  values = [],
  selectedIndex = -1,
  enabled = true,
  onChange,
  onValueChange,
  tintColor,
  appearance,
  style,
  testID,
}: SegmentedControlProps) {
  const systemScheme = useColorScheme();
  const effectiveAppearance = appearance ?? (systemScheme === 'dark' ? 'dark' : 'light');
  return (
    <Control
      kind="segmented"
      choices={values}
      value={selectedIndex}
      tint={toArgbHex(tintColor)}
      appearance={effectiveAppearance}
      disabled={!enabled}
      testID={testID}
      style={[{ width: '100%', height: 40 }, style]}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
        if (!enabled || !Number.isInteger(nativeEvent)) return;
        if (nativeEvent < 0 || nativeEvent >= values.length) return;
        const val = values[nativeEvent] ?? '';
        onValueChange?.(val);
        onChange?.(buildChangeEvent(nativeEvent, val));
      }}
    />
  );
}
