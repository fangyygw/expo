import { Fragment } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import { useHarmonyHostTheme } from '../HarmonyControls';
import { useUniversalLifecycle } from '../hooks';
import { extractFieldSectionSlots } from './FieldSectionSlots';
import type { FieldSectionProps } from './types';

/**
 * HarmonyOS implementation of `FieldGroup.Section` using pure React Native
 * Views and hairline separators (no Web `role="separator"` attribute).
 */
export function FieldSection({
  children,
  title,
  style,
  onAppear,
  onDisappear,
  disabled = false,
  hidden = false,
  testID,
  titleUppercase = false,
}: FieldSectionProps) {
  useUniversalLifecycle(onAppear, onDisappear);
  const systemScheme = useColorScheme();
  const hostTheme = useHarmonyHostTheme();
  const isDark = hostTheme ? hostTheme.isDark : systemScheme === 'dark';

  if (hidden) return null;

  const { header, footer, rows } = extractFieldSectionSlots(children);

  const headerNode =
    header ??
    (title ? (
      <Text
        style={[
          styles.headerText,
          isDark && styles.darkHeaderText,
          titleUppercase && styles.headerTextUppercase,
        ]}>
        {title}
      </Text>
    ) : null);

  return (
    <View
      testID={testID}
      pointerEvents={disabled ? 'none' : 'auto'}
      style={[disabled && styles.disabled, style]}>
      {headerNode ? <View style={styles.headerContainer}>{headerNode}</View> : null}
      {rows.length > 0 ? (
        <View style={[styles.card, isDark && styles.darkCard]}>
          {rows.map((child, index) => (
            <Fragment key={index}>
              <View style={styles.rowWrapper}>{child}</View>
              {index < rows.length - 1 ? (
                <View style={[styles.divider, isDark && styles.darkDivider]} />
              ) : null}
            </Fragment>
          ))}
        </View>
      ) : null}
      {footer ? <View style={styles.footerContainer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.5,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerText: {
    color: '#18181b',
    fontSize: 14,
    fontWeight: '500',
  },
  darkHeaderText: {
    color: '#e4e4e7',
  },
  headerTextUppercase: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontSize: 13,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderStyle: 'solid',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#e4e4e7',
    overflow: 'hidden',
  },
  darkCard: {
    backgroundColor: '#18181b',
    borderColor: '#27272a',
  },
  rowWrapper: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  divider: {
    backgroundColor: '#e4e4e7',
    height: StyleSheet.hairlineWidth,
  },
  darkDivider: {
    backgroundColor: '#27272a',
  },
  footerContainer: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
});
