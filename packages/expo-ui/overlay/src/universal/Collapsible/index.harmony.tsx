import { Pressable, Text, useColorScheme, View } from 'react-native';

import { useHarmonyHostTheme } from '../HarmonyControls';
import type { CollapsibleProps } from './types';

export function Collapsible({
  isOpen,
  onOpenChange,
  label,
  labelStyle,
  children,
}: CollapsibleProps) {
  const systemScheme = useColorScheme();
  const hostTheme = useHarmonyHostTheme();
  const isDark = hostTheme ? hostTheme.isDark : systemScheme === 'dark';
  const defaultColor = isDark ? '#ffffff' : '#1d1d1f';

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        onPress={() => onOpenChange(!isOpen)}
        style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}>
        <Text style={[{ color: defaultColor }, labelStyle]}>{label}</Text>
        <Text style={{ color: defaultColor }}>{isOpen ? '−' : '＋'}</Text>
      </Pressable>
      {isOpen && children}
    </View>
  );
}
export * from './types';
