import { requireNativeView } from 'expo';
import { useEffect, useState } from 'react';
import { processColor, View, useColorScheme, type ColorValue } from 'react-native';

import { buildEvent, buildChangeEvent, type DateTimePickerProps } from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

function toArgbHex(color?: ColorValue): string | undefined {
  if (color == null) return undefined;
  const processed = processColor(color);
  return typeof processed === 'number'
    ? '#' + (processed >>> 0).toString(16).padStart(8, '0')
    : undefined;
}

export function DateTimePicker({
  value,
  mode = 'date',
  presentation,
  display,
  minimumDate,
  maximumDate,
  testID,
  style,
  is24Hour,
  disabled,
  accentColor,
  themeVariant,
  onValueChange,
  onChange,
  onDismiss,
}: DateTimePickerProps) {
  const scheme = useColorScheme();
  const effectiveScheme = themeVariant ?? scheme ?? undefined;
  const inline = presentation === 'inline' || (presentation === undefined && display === 'inline');
  const min = minimumDate?.getTime() ?? new Date(1900, 0, 1).getTime();
  const max = Math.max(
    min,
    maximumDate?.getTime() ?? new Date(2100, 11, 31, 23, 59, 59, 999).getTime()
  );
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  const timestamp = value.getTime();
  const [draft, setDraft] = useState(timestamp);
  const [closed, setClosed] = useState(false);
  const [openGen] = useState(1);
  useEffect(() => setDraft(timestamp), [timestamp]);
  function commit(time: number) {
    const date = new Date(clamp(time));
    if (onValueChange) onValueChange(buildChangeEvent(date), date);
    else onChange?.(buildEvent(date), date);
  }
  function dismiss() {
    setClosed(true);
    if (onDismiss) onDismiss();
    else onChange?.({ ...buildEvent(value), type: 'dismissed' }, value);
  }
  function picker(kind: 'date' | 'time') {
    return (
      <Control
        key={kind}
        kind={kind}
        style={{ height: 176, width: '100%' }}
        disabled={disabled}
        is24Hour={is24Hour}
        tint={toArgbHex(accentColor)}
        appearance={effectiveScheme}
        min={min}
        max={max}
        value={clamp(draft)}
        onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
          if (disabled || !Number.isFinite(nativeEvent)) return;
          const input = new Date(nativeEvent);
          const date = new Date(clamp(draft));
          if (kind === 'date')
            date.setFullYear(input.getFullYear(), input.getMonth(), input.getDate());
          else date.setHours(input.getHours(), input.getMinutes());
          const next = clamp(date.getTime());
          setDraft(next);
          if (inline) commit(next);
        }}
      />
    );
  }
  if (inline) {
    return (
      <View testID={testID} style={style}>
        {mode !== 'time' && picker('date')}
        {mode !== 'date' && picker('time')}
      </View>
    );
  }
  if (closed || disabled) return null;
  return (
    <Control
      kind="datetimeDialog"
      mode={mode}
      openGeneration={openGen}
      value={clamp(draft)}
      min={min}
      max={max}
      is24Hour={is24Hour}
      tint={toArgbHex(accentColor)}
      appearance={effectiveScheme}
      disabled={disabled}
      testID={testID}
      style={{ width: 0, height: 0 }}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
        if (disabled || !Number.isFinite(nativeEvent)) return;
        setClosed(true);
        commit(nativeEvent);
      }}
      onDismiss={() => {
        dismiss();
      }}
    />
  );
}
