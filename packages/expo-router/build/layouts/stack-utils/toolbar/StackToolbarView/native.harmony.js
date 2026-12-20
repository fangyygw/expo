"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeToolbarView = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_native_1 = require("react-native");
const NativeToolbarView = ({ children, hidden }) => {
    if (hidden) {
        return null;
    }
    return (0, jsx_runtime_1.jsx)(react_native_1.View, { children: children });
};
exports.NativeToolbarView = NativeToolbarView;
//# sourceMappingURL=native.harmony.js.map