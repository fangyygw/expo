"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeToolbarButton = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_native_1 = require("react-native");
const context_1 = require("../context");
const defaults_1 = require("../defaults");
const NativeToolbarButton = (props) => {
    const toolbarColors = (0, context_1.useToolbarColors)();
    if (props.hidden) {
        return null;
    }
    const tintColor = props.imageRenderingMode === 'original'
        ? undefined
        : (props.tintColor ?? toolbarColors.tintColor ?? (0, defaults_1.DEFAULT_TOOLBAR_TINT_COLOR)());
    return ((0, jsx_runtime_1.jsxs)(react_native_1.Pressable, { onPress: props.disabled ? undefined : props.onPress, disabled: props.disabled, accessibilityRole: "button", accessibilityLabel: props.accessibilityLabel ?? props.label, accessibilityHint: props.accessibilityHint, style: ({ pressed }) => [
            styles.button,
            props.disabled && styles.disabled,
            pressed && !props.disabled && styles.pressed,
        ], children: [props.source ? ((0, jsx_runtime_1.jsx)(react_native_1.Image, { source: props.source, style: [styles.icon, tintColor ? { tintColor } : undefined] })) : props.label ? ((0, jsx_runtime_1.jsx)(react_native_1.Text, { style: [styles.label, tintColor ? { color: tintColor } : undefined], children: props.label })) : null, props.badge?.value ? ((0, jsx_runtime_1.jsx)(react_native_1.View, { style: styles.badge, children: (0, jsx_runtime_1.jsx)(react_native_1.Text, { style: styles.badgeText, children: props.badge.value }) })) : null] }));
};
exports.NativeToolbarButton = NativeToolbarButton;
const styles = react_native_1.StyleSheet.create({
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
//# sourceMappingURL=native.harmony.js.map