"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.processHeaderItemsForPlatform = processHeaderItemsForPlatform;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_native_1 = require("react-native");
const context_1 = require("./context");
function processHeaderItemsForPlatform(children, placement, colors) {
    if (placement !== 'left' && placement !== 'right') {
        return null;
    }
    const headerContent = (props) => ((0, jsx_runtime_1.jsx)(HarmonyHeaderToolbarHost, { placement: placement, colors: colors, headerProps: props, children: children }));
    if (placement === 'left') {
        return {
            headerShown: true,
            headerLeft: headerContent,
        };
    }
    return {
        headerShown: true,
        headerRight: headerContent,
    };
}
function HarmonyHeaderToolbarHost({ children, placement, colors, headerProps, }) {
    const effectiveColors = (0, react_1.useMemo)(() => ({
        ...colors,
        tintColor: colors?.tintColor ?? headerProps?.tintColor,
    }), [colors, headerProps?.tintColor]);
    return ((0, jsx_runtime_1.jsx)(context_1.ToolbarPlacementContext.Provider, { value: placement, children: (0, jsx_runtime_1.jsx)(context_1.ToolbarColorContext.Provider, { value: effectiveColors, children: (0, jsx_runtime_1.jsx)(react_native_1.View, { style: styles.row, children: children }) }) }));
}
const styles = react_native_1.StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
});
//# sourceMappingURL=processHeaderItemsForPlatform.harmony.js.map