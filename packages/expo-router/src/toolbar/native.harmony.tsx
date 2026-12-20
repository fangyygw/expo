'use client';
import * as React from 'react';
import { Keyboard, StyleSheet, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RouterToolbarHostProps, RouterToolbarItemProps } from './native.types';

export function RouterToolbarHost(props: RouterToolbarHostProps) {
  const insets = useSafeAreaInsets();
  const dark = useColorScheme() === 'dark';
  const [keyboardHeight, setKeyboardHeight] = React.useState(0);

  React.useEffect(() => {
    if (!props.withImePadding) {
      setKeyboardHeight(0);
      return undefined;
    }

    const showSub = Keyboard.addListener('keyboardDidShow', (event) => {
      const height = event?.endCoordinates?.height;
      setKeyboardHeight(typeof height === 'number' && height > 0 ? height : 0);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [props.withImePadding]);

  const bottomOffset = Math.max(insets.bottom, keyboardHeight) + 12;

  return (
    <View
      testID="RouterToolbarWrapper"
      style={[styles.container, { paddingBottom: bottomOffset }]}
      pointerEvents="box-none">
      <View
        testID="RouterToolbarHost"
        style={[
          styles.bar,
          {
            backgroundColor: props.backgroundColor ?? (dark ? '#232327' : '#FFFFFF'),
            borderColor: dark ? '#3A3A40' : '#E2E2E8',
          },
        ]}>
        {props.children}
      </View>
    </View>
  );
}

export function RouterToolbarItem(_props: RouterToolbarItemProps) {
  return null;
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    maxWidth: '100%',
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
});
