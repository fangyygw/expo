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
exports.RouterToolbarHost = RouterToolbarHost;
exports.RouterToolbarItem = RouterToolbarItem;
const jsx_runtime_1 = require("react/jsx-runtime");
const React = __importStar(require("react"));
const react_native_1 = require("react-native");
const react_native_safe_area_context_1 = require("react-native-safe-area-context");
function RouterToolbarHost(props) {
    const insets = (0, react_native_safe_area_context_1.useSafeAreaInsets)();
    const dark = (0, react_native_1.useColorScheme)() === 'dark';
    const [keyboardHeight, setKeyboardHeight] = React.useState(0);
    React.useEffect(() => {
        if (!props.withImePadding) {
            setKeyboardHeight(0);
            return undefined;
        }
        const showSub = react_native_1.Keyboard.addListener('keyboardDidShow', (event) => {
            const height = event?.endCoordinates?.height;
            setKeyboardHeight(typeof height === 'number' && height > 0 ? height : 0);
        });
        const hideSub = react_native_1.Keyboard.addListener('keyboardDidHide', () => {
            setKeyboardHeight(0);
        });
        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, [props.withImePadding]);
    const bottomOffset = Math.max(insets.bottom, keyboardHeight) + 12;
    return ((0, jsx_runtime_1.jsx)(react_native_1.View, { testID: "RouterToolbarWrapper", style: [styles.container, { paddingBottom: bottomOffset }], pointerEvents: "box-none", children: (0, jsx_runtime_1.jsx)(react_native_1.View, { testID: "RouterToolbarHost", style: [
                styles.bar,
                {
                    backgroundColor: props.backgroundColor ?? (dark ? '#232327' : '#FFFFFF'),
                    borderColor: dark ? '#3A3A40' : '#E2E2E8',
                },
            ], children: props.children }) }));
}
function RouterToolbarItem(_props) {
    return null;
}
const styles = react_native_1.StyleSheet.create({
    container: {
        ...react_native_1.StyleSheet.absoluteFill,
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
        borderWidth: react_native_1.StyleSheet.hairlineWidth,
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
//# sourceMappingURL=native.harmony.js.map