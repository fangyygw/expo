import { Pressable, Text, View } from 'react-native';
import type { CollapsibleProps } from './types';

export function Collapsible({
  isOpen,
  onOpenChange,
  label,
  labelStyle,
  children,
}: CollapsibleProps) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        onPress={() => onOpenChange(!isOpen)}
        style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 }}>
        <Text style={labelStyle}>{label}</Text>
        <Text>{isOpen ? '−' : '＋'}</Text>
      </Pressable>
      {isOpen && children}
    </View>
  );
}
export * from './types';
