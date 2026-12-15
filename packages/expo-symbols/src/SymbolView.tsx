import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';
import { loadAsync, type FontSource } from 'expo-font';
import { useState, useEffect, useMemo, type JSX } from 'react';
import { processColor, Platform, PlatformColor, Text, View } from 'react-native';

import type { SymbolViewProps } from './SymbolModule.types';
import { androidSymbolToString } from './android';
import { getFont } from './utils';

// trying to mirror iOS implementation
const DEFAULT_SYMBOL_COLOR =
  Platform.OS === 'android' ? PlatformColor('@android:color/system_primary_dark') : '#7d9bd4';

const harmony = String(Platform.OS) === 'harmony';
const NativeSymbol = harmony
  ? requireNativeViewManager<{
      name: string;
      size: number;
      tintColor?: unknown;
      weight?: unknown;
      style?: unknown;
    }>('SymbolModule')
  : null;
const symbols = harmony
  ? requireOptionalNativeModule<{ isSymbolAvailable(name: string): boolean }>('SymbolModule')
  : null;

export function SymbolView(props: SymbolViewProps): JSX.Element {
  const name = typeof props.name === 'object' ? props.name.harmony : undefined;
  if (name && NativeSymbol && symbols?.isSymbolAvailable(name)) {
    const size = props.size ?? 24;
    if (!Number.isFinite(size) || size < 0) throw new RangeError('Invalid symbol size');
    const colors = Array.isArray(props.colors) ? props.colors : [props.colors];
    for (const color of [props.tintColor, ...colors]) {
      if (color != null && typeof processColor(color) !== 'number')
        throw new TypeError('Invalid symbol color');
    }
    return (
      <NativeSymbol
        name={name}
        size={size}
        tintColor={props.tintColor}
        weight={props.weight}
        style={[{ width: size, height: size }, props.style]}
      />
    );
  }
  return <MaterialSymbol {...props} />;
}

function MaterialSymbol(props: SymbolViewProps): JSX.Element {
  const font = useMemo(() => getFont(props.weight), [props.weight]);
  const name =
    typeof props.name === 'object'
      ? harmony
        ? (props.name.android ?? props.name.web)
        : props.name[Platform.OS === 'android' ? 'android' : 'web']
      : null;
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    loadAsync({
      [font.name]: {
        uri: font.font,
        testString: name ? androidSymbolToString(name) : undefined,
      } as FontSource,
    })
      .then(() => setLoaded(true))
      .catch(() => {
        /* noop */
      });
  }, []);
  if (!name) {
    return <>{props.fallback}</>;
  }
  const size = props.size ?? 24;
  const style = [{ width: size, height: size }, props.style];
  if (!loaded) {
    return <View style={style} />;
  }
  return (
    <View style={style}>
      <Text
        style={{
          fontFamily: font.name,
          color: props.tintColor ?? DEFAULT_SYMBOL_COLOR,
          fontSize: size,
          lineHeight: size,
        }}>
        {androidSymbolToString(name)}
      </Text>
    </View>
  );
}
