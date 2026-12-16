import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { extractListItemSlots } from './ListItemSlots';
import type { ListItemProps } from './types';

function renderSupporting(node: ReactNode): ReactNode {
  if (typeof node === 'string') {
    return <Text style={styles.supportingText}>{node}</Text>;
  }
  return node;
}

export function ListItem(props: ListItemProps) {
  const {
    children,
    onPress,
    leading: leadingProp,
    trailing: trailingProp,
    supportingText,
    testID,
  } = props;

  const isDark = useColorScheme() === 'dark';
  const slots = extractListItemSlots(children);
  const leading = slots.leading ?? leadingProp;
  const trailing = slots.trailing ?? trailingProp;
  const supporting = slots.supporting ?? supportingText;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && onPress ? styles.pressed : undefined]}
      testID={testID}>
      {leading != null ? <View style={styles.slot}>{leading}</View> : null}
      <View style={styles.main}>
        <Text style={isDark && styles.darkText}>{slots.headline}</Text>
        {supporting != null ? renderSupporting(supporting) : null}
      </View>
      {trailing != null ? <View style={styles.slot}>{trailing}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  pressed: {
    opacity: 0.7,
  },
  main: {
    flexDirection: 'column',
    gap: 2,
    flex: 1,
    minWidth: 0,
  },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  supportingText: {
    fontSize: 13,
    color: '#6b7280',
  },
  darkText: {
    color: '#fff',
  },
});

export * from './types';
