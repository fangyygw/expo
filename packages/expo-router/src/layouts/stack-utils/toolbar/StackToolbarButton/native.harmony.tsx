'use client';
import * as React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { NativeToolbarButtonProps } from './types';
import { useToolbarColors } from '../context';
import { DEFAULT_TOOLBAR_TINT_COLOR } from '../defaults';

export const NativeToolbarButton: React.FC<NativeToolbarButtonProps> = (props) => {
  const toolbarColors = useToolbarColors();
  if (props.hidden) {
    return null;
  }

  const tintColor =
    props.imageRenderingMode === 'original'
      ? undefined
      : (props.tintColor ?? toolbarColors.tintColor ?? DEFAULT_TOOLBAR_TINT_COLOR());

  return (
    <Pressable
      onPress={props.disabled ? undefined : props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      style={({ pressed }) => [
        styles.button,
        props.disabled && styles.disabled,
        pressed && !props.disabled && styles.pressed,
      ]}>
      {props.source ? (
        <Image
          source={props.source}
          style={[styles.icon, tintColor ? { tintColor } : undefined]}
        />
      ) : props.label ? (
        <Text style={[styles.label, tintColor ? { color: tintColor } : undefined]}>
          {props.label}
        </Text>
      ) : null}
      {props.badge?.value ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{props.badge.value}</Text>
        </View>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minWidth: 32,
    minHeight: 32,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.65,
  },
  icon: {
    width: 24,
    height: 24,
    resizeMode: 'contain',
  },
  label: {
    fontSize: 15,
    fontWeight: '500',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
});
