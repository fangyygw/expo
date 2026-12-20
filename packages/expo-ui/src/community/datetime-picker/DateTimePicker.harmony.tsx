import { requireNativeView } from 'expo';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { buildEvent, buildChangeEvent, type DateTimePickerProps } from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

export function DateTimePicker({
  value,
  mode = 'date',
  presentation = 'dialog',
  minimumDate,
  maximumDate,
  testID,
  style,
  is24Hour,
  disabled,
  accentColor,
  themeVariant,
  positiveButton,
  negativeButton,
  onValueChange,
  onChange,
  onDismiss,
}: DateTimePickerProps) {
  const scheme = useColorScheme();
  const dark = (themeVariant ?? scheme) === 'dark';
  const inline = presentation === 'inline';
  const min = minimumDate?.getTime() ?? new Date(1900, 0, 1).getTime();
  const max = Math.max(
    min,
    maximumDate?.getTime() ?? new Date(2100, 11, 31, 23, 59, 59, 999).getTime()
  );
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  const timestamp = value.getTime();
  const [draft, setDraft] = useState(timestamp);
  const [closed, setClosed] = useState(false);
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
  const body = (
    <View testID={testID} style={style}>
      {mode !== 'time' && picker('date')}
      {mode !== 'date' && picker('time')}
    </View>
  );
  if (inline) return body;
  if (closed || disabled) return null;
  const color = accentColor ?? (dark ? '#91bfff' : '#0063c7');
  return (
    <Modal transparent visible onRequestClose={dismiss} animationType="fade">
      <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#0006' }}>
        <Pressable
          accessibilityLabel="Dismiss"
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
        />
        <View style={{ padding: 16, borderRadius: 20, backgroundColor: dark ? '#222' : 'white' }}>
          {body}
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            <Pressable accessibilityRole="button" style={{ padding: 14 }} onPress={dismiss}>
              <Text style={{ color }}>{negativeButton?.label ?? 'Cancel'}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              style={{ padding: 14 }}
              onPress={() => {
                setClosed(true);
                commit(draft);
              }}>
              <Text style={{ color }}>{positiveButton?.label ?? 'OK'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
