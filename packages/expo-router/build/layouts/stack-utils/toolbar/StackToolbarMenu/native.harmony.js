"use strict";
'use client';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeToolbarMenuAction = exports.NativeToolbarMenu = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const React = __importStar(require("react"));
const react_native_1 = require("react-native");
const context_1 = require("../context");
const defaults_1 = require("../defaults");
const MenuCloseContext = React.createContext(null);
const NativeToolbarMenu = (props) => {
    const [open, setOpen] = React.useState(false);
    const toolbarColors = (0, context_1.useToolbarColors)();
    if (props.hidden) {
        return null;
    }
    const tintColor = props.imageRenderingMode === 'original'
        ? undefined
        : (props.tintColor ?? toolbarColors.tintColor ?? (0, defaults_1.DEFAULT_TOOLBAR_TINT_COLOR)());
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(react_native_1.Pressable, { onPress: props.disabled ? undefined : () => setOpen(true), disabled: props.disabled, accessibilityRole: "button", accessibilityLabel: props.accessibilityLabel ?? props.label ?? props.title, style: ({ pressed }) => [
                    styles.trigger,
                    props.disabled && styles.disabled,
                    pressed && !props.disabled && styles.pressed,
                ], children: props.source ? ((0, jsx_runtime_1.jsx)(react_native_1.Image, { source: props.source, style: [styles.icon, tintColor ? { tintColor } : undefined] })) : ((0, jsx_runtime_1.jsx)(react_native_1.Text, { style: [styles.label, tintColor ? { color: tintColor } : undefined], children: props.label ?? props.title ?? '•••' })) }), (0, jsx_runtime_1.jsx)(react_native_1.Modal, { visible: open, transparent: true, animationType: "fade", onRequestClose: () => setOpen(false), children: (0, jsx_runtime_1.jsx)(react_native_1.Pressable, { style: styles.backdrop, onPress: () => setOpen(false), children: (0, jsx_runtime_1.jsxs)(react_native_1.View, { style: styles.sheet, children: [props.title ? (0, jsx_runtime_1.jsx)(react_native_1.Text, { style: styles.sheetTitle, children: props.title }) : null, (0, jsx_runtime_1.jsx)(MenuCloseContext.Provider, { value: () => setOpen(false), children: props.children })] }) }) })] }));
};
exports.NativeToolbarMenu = NativeToolbarMenu;
const NativeToolbarMenuAction = (props) => {
    const close = React.useContext(MenuCloseContext);
    if (props.hidden) {
        return null;
    }
    return ((0, jsx_runtime_1.jsx)(react_native_1.Pressable, { disabled: props.disabled, onPress: () => {
            if (!props.unstable_keepPresented) {
                close?.();
            }
            props.onPress?.();
        }, style: ({ pressed }) => [
            styles.item,
            props.disabled && styles.disabled,
            pressed && !props.disabled && styles.itemPressed,
        ], children: (0, jsx_runtime_1.jsxs)(react_native_1.Text, { style: [
                styles.itemText,
                props.destructive && styles.destructive,
            ], children: [props.isOn ? '✓ ' : '', props.children] }) }));
};
exports.NativeToolbarMenuAction = NativeToolbarMenuAction;
const styles = react_native_1.StyleSheet.create({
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
//# sourceMappingURL=native.harmony.js.map