"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeToolbarSpacer = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_native_1 = require("react-native");
const context_1 = require("../context");
const NativeToolbarSpacer = ({ width, hidden }) => {
    const placement = (0, context_1.useToolbarPlacement)();
    if (hidden) {
        return null;
    }
    if (typeof width === 'number' && width > 0) {
        return (0, jsx_runtime_1.jsx)(react_native_1.View, { style: { width } });
    }
    if (placement === 'bottom') {
        return (0, jsx_runtime_1.jsx)(react_native_1.View, { style: { flex: 1, minWidth: 8 } });
    }
    return null;
};
exports.NativeToolbarSpacer = NativeToolbarSpacer;
//# sourceMappingURL=native.harmony.js.map