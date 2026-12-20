import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';
import { processColor } from 'react-native';
const NativeSymbol = requireNativeViewManager('SymbolModule');
const symbols = requireOptionalNativeModule('SymbolModule');
function parseHarmonyColor(color) {
    const processed = processColor(color);
    if (typeof processed !== 'number' || !Number.isFinite(processed)) {
        throw new TypeError('Invalid symbol color');
    }
    return '#' + (processed >>> 0).toString(16).padStart(8, '0');
}
export function SymbolView(props) {
    const { name: propName, fallback, type: propType, scale: _scale, weight: propWeight, colors: propColors, size: propSize, tintColor: propTintColor, resizeMode: _resizeMode, animationSpec: _animationSpec, style, ...viewProps } = props;
    const name = typeof propName === 'object' && propName !== null ? propName.harmony : undefined;
    if (!name || typeof name !== 'string' || !NativeSymbol || !symbols?.isSymbolAvailable(name)) {
        return _jsx(_Fragment, { children: fallback });
    }
    const size = propSize ?? 24;
    if (typeof size !== 'number' || !Number.isFinite(size) || size < 0) {
        throw new RangeError('Invalid symbol size');
    }
    const tintColor = propTintColor != null ? parseHarmonyColor(propTintColor) : undefined;
    const rawColors = Array.isArray(propColors)
        ? propColors
        : propColors != null
            ? [propColors]
            : [];
    const parsedColors = [];
    for (const color of rawColors) {
        if (color != null) {
            const hex = parseHarmonyColor(color);
            if (parsedColors.length < 3) {
                parsedColors.push(hex);
            }
        }
    }
    const type = propType ?? 'monochrome';
    const weight = typeof propWeight === 'string' ? propWeight : 'regular';
    return (_jsx(NativeSymbol, { ...viewProps, name: name, size: size, type: type, weight: weight, tintColor: tintColor, colors: parsedColors, style: [{ width: size, height: size }, style] }));
}
//# sourceMappingURL=SymbolView.harmony.js.map