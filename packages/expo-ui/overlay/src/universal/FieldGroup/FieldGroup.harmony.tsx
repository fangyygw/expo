import { ScrollView, StyleSheet, View } from 'react-native';

import { useHarmonyHostTheme } from '../HarmonyControls';
import { useUniversalLifecycle } from '../hooks';
import { groupFieldGroupChildren } from './groupChildren';
import type { FieldGroupProps } from './types';

/**
 * HarmonyOS implementation of `FieldGroup`, rendering grouped settings rows in
 * a pure React Native ScrollView without Web-only CSS properties.
 */
export function FieldGroup({
  children,
  style,
  onAppear,
  onDisappear,
  disabled = false,
  hidden = false,
  testID,
}: FieldGroupProps) {
  useUniversalLifecycle(onAppear, onDisappear);
  const hostTheme = useHarmonyHostTheme();
  const isDark = hostTheme?.isDark ?? false;

  if (hidden) return null;

  return (
    <ScrollView
      testID={testID}
      scrollEnabled={!disabled}
      style={[
        styles.container,
        isDark && styles.darkContainer,
        disabled && styles.disabled,
        style,
      ]}
      contentContainerStyle={styles.contentContainer}>
      <View pointerEvents={disabled ? 'none' : 'auto'} style={styles.sections}>
        {groupFieldGroupChildren(children)}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#f4f4f5',
    flex: 1,
  },
  darkContainer: {
    backgroundColor: '#09090b',
  },
  disabled: {
    opacity: 0.5,
  },
  contentContainer: {
    padding: 16,
  },
  sections: {
    gap: 20,
  },
});

export * from './types';
