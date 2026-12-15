import { useImperativeHandle, useState, type ComponentType } from 'react';
import { Pressable, Text, useColorScheme } from 'react-native';

import { ChoiceList } from '../ChoiceList.harmony';
import {
  extractPickerItems,
  PickerItem,
  type PickerItemProps,
  type PickerItemValue,
  type PickerProps,
} from './types';

export function Picker<T extends PickerItemValue>({
  ref,
  children,
  enabled = true,
  selectedValue,
  onValueChange,
  testID,
  style,
}: PickerProps<T>) {
  const items = extractPickerItems<T>(children);
  const [open, setOpen] = useState(false);
  const dark = useColorScheme() === 'dark';
  const color = dark ? 'white' : '#161616';
  const selected = items.findIndex((item) => Object.is(item.value, selectedValue));
  const disabled = !enabled || !items.length;
  const focus = () => {
    if (!disabled) setOpen(true);
  };
  const blur = () => setOpen(false);
  useImperativeHandle(ref, () => ({ focus, blur }));
  return (
    <>
      <Pressable
        testID={testID}
        disabled={disabled}
        accessibilityRole="combobox"
        accessibilityState={{ disabled, expanded: open && !disabled }}
        onPress={focus}
        style={[
          {
            minHeight: 44,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            opacity: disabled ? 0.45 : 1,
          },
          style,
        ]}>
        <Text style={{ flex: 1, color }}>{items[selected]?.label ?? items[0]?.label}</Text>
        <Text style={{ color }}>⌄</Text>
      </Pressable>
      {open && !disabled && (
        <ChoiceList dark={dark} onClose={blur}>
          {items.map((item, index) => {
            const active = index === Math.max(0, selected);
            return (
              <Pressable
                key={index}
                accessibilityRole="radio"
                accessibilityState={{ checked: active, disabled: item.enabled === false }}
                disabled={item.enabled === false}
                onPress={() => {
                  if (item.enabled === false) return;
                  blur();
                  if (index !== selected) onValueChange?.(item.value, index);
                }}
                style={{
                  backgroundColor: item.backgroundColor,
                  opacity: item.enabled === false ? 0.4 : 1,
                  paddingHorizontal: 20,
                  paddingVertical: 14,
                }}>
                <Text
                  style={{
                    color: item.color ?? color,
                    fontFamily: item.fontFamily,
                    fontSize: item.fontSize ?? 16,
                  }}>
                  {item.label}
                  {active ? '  ✓' : ''}
                </Text>
              </Pressable>
            );
          })}
        </ChoiceList>
      )}
    </>
  );
}
Picker.Item = PickerItem as ComponentType<PickerItemProps>;
