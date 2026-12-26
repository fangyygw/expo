'use client';
import * as React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import type { NativeToolbarMenuActionProps, NativeToolbarMenuProps } from './types';
import { useToolbarColors } from '../context';
import { DEFAULT_TOOLBAR_TINT_COLOR } from '../defaults';

const MenuCloseContext = React.createContext<(() => void) | null>(null);

export const NativeToolbarMenu: React.FC<NativeToolbarMenuProps> = (props) => {
  const [open, setOpen] = React.useState(false);
  const toolbarColors = useToolbarColors();

  if (props.hidden) {
    return null;
  }

  const tintColor =
    props.imageRenderingMode === 'original'
      ? undefined
      : (props.tintColor ?? toolbarColors.tintColor ?? DEFAULT_TOOLBAR_TINT_COLOR());

  return (
    <>
      <Pressable
        onPress={props.disabled ? undefined : () => setOpen(true)}
        disabled={props.disabled}
        accessibilityRole="button"
        accessibilityLabel={props.accessibilityLabel ?? props.label ?? props.title}
        style={({ pressed }) => [
          styles.trigger,
          props.disabled && styles.disabled,
          pressed && !props.disabled && styles.pressed,
        ]}>
        {props.source ? (
          <Image
            source={props.source}
            style={[styles.icon, tintColor ? { tintColor } : undefined]}
          />
        ) : (
          <Text style={[styles.label, tintColor ? { color: tintColor } : undefined]}>
            {props.label ?? props.title ?? '•••'}
          </Text>
        )}
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            {props.title ? <Text style={styles.sheetTitle}>{props.title}</Text> : null}
            <MenuCloseContext.Provider value={() => setOpen(false)}>
              {props.children}
            </MenuCloseContext.Provider>
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

export const NativeToolbarMenuAction: React.FC<NativeToolbarMenuActionProps> = (props) => {
  const close = React.useContext(MenuCloseContext);
  if (props.hidden) {
    return null;
  }
  return (
    <Pressable
      disabled={props.disabled}
      onPress={() => {
        if (!props.unstable_keepPresented) {
          close?.();
        }
        props.onPress?.();
      }}
      style={({ pressed }) => [
        styles.item,
        props.disabled && styles.disabled,
        pressed && !props.disabled && styles.itemPressed,
      ]}>
      <Text
        style={[
          styles.itemText,
          props.destructive && styles.destructive,
        ]}>
        {props.isOn ? '✓ ' : ''}
        {props.children}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  trigger: {
    minWidth: 32,
    minHeight: 32,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    minWidth: 220,
    maxWidth: 320,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    overflow: 'hidden',
  },
  sheetTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666666',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  item: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  itemPressed: {
    backgroundColor: '#F2F2F7',
  },
  itemText: {
    fontSize: 16,
    color: '#1C1C1E',
  },
  destructive: {
    color: '#FF3B30',
  },
});
