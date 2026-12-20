import { jsx as _jsx } from "react/jsx-runtime";
import { requireNativeViewManager } from 'expo-modules-core';
import { I18nManager, processColor, StyleSheet } from 'react-native';
import { extractHarmonyBorderRadii, } from './harmonyGradient';
const Gradient = requireNativeViewManager('ExpoLinearGradient');
function resolvePoint(point, fallback) {
    if (Array.isArray(point) &&
        point.length === 2 &&
        typeof point[0] === 'number' &&
        typeof point[1] === 'number' &&
        Number.isFinite(point[0]) &&
        Number.isFinite(point[1])) {
        return point;
    }
    return fallback;
}
export default function NativeLinearGradient({ colors, locations, startPoint, endPoint, dither: _dither, style, ...props }) {
    const parsedColors = Array.isArray(colors)
        ? colors.map((color) => {
            const processed = processColor(color);
            return typeof processed === 'number' && Number.isFinite(processed) ? processed >>> 0 : 0;
        })
        : [];
    const resolvedStart = resolvePoint(startPoint, [0.5, 0]);
    const resolvedEnd = resolvePoint(endPoint, [0.5, 1]);
    const borderRadii = extractHarmonyBorderRadii(StyleSheet.flatten(style), I18nManager.isRTL);
    return (_jsx(Gradient, { ...props, colors: parsedColors, locations: locations ?? null, startPoint: resolvedStart, endPoint: resolvedEnd, borderRadii: borderRadii, style: style }));
}
//# sourceMappingURL=NativeLinearGradient.harmony.js.map