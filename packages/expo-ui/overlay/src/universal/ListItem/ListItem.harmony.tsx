import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type TextStyle,
} from 'react-native';

import { useHarmonyHostTheme } from '../HarmonyControls';
import { extractListItemSlots } from './ListItemSlots';
import type { ListItemProps } from './types';

function renderNode(node: ReactNode, textStyle?: (TextStyle | false | undefined)[]): ReactNode {
  if (typeof node === 'string' || typeof node === 'number') {
    return <Text style={textStyle}>{node}</Text>;
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) =>
      typeof child === 'string' || typeof child === 'number' ? (
        <Text key={idx} style={textStyle}>
          {child}
        </Text>
      ) : (
        child
      )
    );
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
    colors,
    testID,
  } = props;

  const systemScheme = useColorScheme();
  const hostTheme = useHarmonyHostTheme();
  const isDark = hostTheme ? hostTheme.isDark : systemScheme === 'dark';
  const slots = extractListItemSlots(children);
  const leading = slots.leading ?? leadingProp;
  const trailing = slots.trailing ?? trailingProp;
  const supporting = slots.supporting ?? supportingText;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        colors?.containerColor != null ? { backgroundColor: colors.containerColor } : undefined,
        pressed && onPress ? styles.pressed : undefined,
      ]}
      testID={testID}>
      {leading != null ? (
        <View style={styles.slot}>
          {renderNode(leading, [
            isDark && styles.darkText,
            colors?.leadingContentColor != null ? { color: colors.leadingContentColor } : undefined,
          ])}
        </View>
      ) : null}
      <View style={styles.main}>
        {renderNode(slots.headline, [
          isDark && styles.darkText,
          colors?.contentColor != null ? { color: colors.contentColor } : undefined,
        ])}
        {supporting != null
          ? renderNode(supporting, [
              styles.supportingText,
              isDark && styles.darkSupportingText,
              colors?.supportingContentColor != null
                ? { color: colors.supportingContentColor }
                : undefined,
            ])
          : null}
      </View>
      {trailing != null ? (
        <View style={styles.slot}>
          {renderNode(trailing, [
            isDark && styles.darkText,
            colors?.trailingContentColor != null
              ? { color: colors.trailingContentColor }
              : undefined,
          ])}
        </View>
      ) : null}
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
  darkSupportingText: {
    color: '#a1a1aa',
  },
  darkText: {
    color: '#fff',
  },
});

export * from './types';
