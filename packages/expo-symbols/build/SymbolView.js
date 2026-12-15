import { jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';
import { loadAsync } from 'expo-font';
import { useState, useEffect, useMemo } from 'react';
import { processColor, Platform, PlatformColor, Text, View } from 'react-native';
import { androidSymbolToString } from './android';
import { getFont } from './utils';
// trying to mirror iOS implementation
const DEFAULT_SYMBOL_COLOR = Platform.OS === 'android' ? PlatformColor('@android:color/system_primary_dark') : '#7d9bd4';
const harmony = String(Platform.OS) === 'harmony';
const NativeSymbol = harmony
    ? requireNativeViewManager('SymbolModule')
    : null;
const symbols = harmony
    ? requireOptionalNativeModule('SymbolModule')
    : null;
export function SymbolView(props) {
    const name = typeof props.name === 'object' ? props.name.harmony : undefined;
    if (name && NativeSymbol && symbols?.isSymbolAvailable(name)) {
        const size = props.size ?? 24;
        if (!Number.isFinite(size) || size < 0)
            throw new RangeError('Invalid symbol size');
        const colors = Array.isArray(props.colors) ? props.colors : [props.colors];
        for (const color of [props.tintColor, ...colors]) {
            if (color != null && typeof processColor(color) !== 'number')
                throw new TypeError('Invalid symbol color');
        }
        return (_jsx(NativeSymbol, { name: name, size: size, tintColor: props.tintColor, weight: props.weight, style: [{ width: size, height: size }, props.style] }));
    }
    return _jsx(MaterialSymbol, { ...props });
}
function MaterialSymbol(props) {
    const font = useMemo(() => getFont(props.weight), [props.weight]);
    const name = typeof props.name === 'object'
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
            },
        })
            .then(() => setLoaded(true))
            .catch(() => {
            /* noop */
        });
    }, []);
    if (!name) {
        return _jsx(_Fragment, { children: props.fallback });
    }
    const size = props.size ?? 24;
    const style = [{ width: size, height: size }, props.style];
    if (!loaded) {
        return _jsx(View, { style: style });
    }
    return (_jsx(View, { style: style, children: _jsx(Text, { style: {
                fontFamily: font.name,
                color: props.tintColor ?? DEFAULT_SYMBOL_COLOR,
                fontSize: size,
                lineHeight: size,
            }, children: androidSymbolToString(name) }) }));
}
//# sourceMappingURL=SymbolView.js.map