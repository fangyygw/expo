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
exports.SplitView = void 0;
exports.SplitViewColumn = SplitViewColumn;
exports.SplitViewInspector = SplitViewInspector;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = __importStar(require("react"));
const react_native_1 = require("react-native");
const react_native_safe_area_context_1 = require("react-native-safe-area-context");
const usePathname_1 = require("../hooks/usePathname");
const IsWithinLayoutContext_1 = require("../layouts/IsWithinLayoutContext");
const native_1 = require("../react-navigation/native");
const Navigator_1 = require("../views/Navigator");
const WithinSplitView = (0, react_1.createContext)(false);
function SplitViewColumn({ children }) {
    return (0, jsx_runtime_1.jsx)(react_native_safe_area_context_1.SafeAreaProvider, { children: children });
}
function SplitViewInspector({ children }) {
    return (0, jsx_runtime_1.jsx)(react_native_safe_area_context_1.SafeAreaProvider, { children: children });
}
function size(container, preferred, min = 0, max = container) {
    const width = preferred && preferred > 0 ? (preferred <= 1 ? preferred * container : preferred) : min;
    return Math.min(container, Math.max(0, min, Math.min(width, max)));
}
function event(nativeEvent) {
    return { nativeEvent };
}
// RNOH Screens consumes system back in NavDestination before the RN BackHandler.
// Only protect the enclosing route while an inner column or inspector can close.
function ColumnBackGuard({ onBack }) {
    const navigation = (0, native_1.useNavigation)();
    (0, native_1.usePreventRemove)(true, ({ data }) => {
        if (data.action.type === 'GO_BACK' ||
            (data.action.type === 'POP' &&
                (!data.action.payload ||
                    !('count' in data.action.payload) ||
                    data.action.payload.count === 1)))
            onBack();
        else
            navigation.dispatch(data.action);
    });
    return null;
}
function SplitViewNavigator({ ref, children, style, columnMetrics: m = {}, preferredDisplayMode = 'automatic', preferredSplitBehavior = 'automatic', topColumnForCollapsing = 'secondary', primaryEdge = 'leading', displayModeButtonVisibility = 'automatic', showSecondaryToggleButton, showInspector, onInspectorHide, onCollapse, onExpand, onDisplayModeWillChange, primaryBackgroundStyle, colorScheme, onLayout, orientation, presentsWithGesture = true, ...viewProps }) {
    if ((0, react_1.useContext)(WithinSplitView))
        throw new Error('There can only be one SplitView in the navigation hierarchy.');
    const nodes = react_1.default.Children.toArray(children);
    const columns = nodes.filter((child) => (0, react_1.isValidElement)(child) && child.type === SplitViewColumn);
    const inspectors = nodes.filter((child) => (0, react_1.isValidElement)(child) && child.type === SplitViewInspector);
    if (columns.length > 2 || inspectors.length > 1)
        throw new Error('SplitView supports at most two columns and one inspector.');
    if (columns.length + inspectors.length !== nodes.length)
        console.warn('Use only SplitView.Column and SplitView.Inspector inside SplitView.');
    const window = (0, react_native_1.useWindowDimensions)();
    const [measured, measure] = (0, react_1.useState)(0);
    const width = measured || window.width;
    const scheme = (0, react_native_1.useColorScheme)();
    const dark = (colorScheme && colorScheme !== 'inherit' ? colorScheme : scheme) === 'dark';
    const backgroundColor = dark ? '#151517' : '#ffffff';
    const borderColor = dark ? '#424248' : '#d9d9df';
    const primaryWidth = size(width, m.preferredPrimaryColumnWidthOrFraction ?? 0.3, m.minimumPrimaryColumnWidth ?? (m.preferredPrimaryColumnWidthOrFraction ? 0 : 220), m.maximumPrimaryColumnWidth ?? 360);
    const supplementaryWidth = size(width, m.preferredSupplementaryColumnWidthOrFraction ?? 0.25, m.minimumSupplementaryColumnWidth ?? (m.preferredSupplementaryColumnWidthOrFraction ? 0 : 200), m.maximumSupplementaryColumnWidth ?? 340);
    const inspectorWidth = size(width, m.preferredInspectorColumnWidthOrFraction ?? 0.25, m.minimumInspectorColumnWidth ?? (m.preferredInspectorColumnWidthOrFraction ? 0 : 240), m.maximumInspectorColumnWidth ?? 360);
    const detailWidth = size(width, m.preferredSecondaryColumnWidthOrFraction, m.minimumSecondaryColumnWidth ?? 320);
    const compact = columns.length > 0 && width < primaryWidth + detailWidth;
    const [selected, select] = (0, react_1.useState)(topColumnForCollapsing);
    const [expanded, setExpanded] = (0, react_1.useState)(preferredDisplayMode !== 'secondaryOnly');
    const [dismissed, dismiss] = (0, react_1.useState)(false);
    const pathname = (0, usePathname_1.usePathname)();
    const focused = (0, native_1.useIsFocused)();
    const lastPath = (0, react_1.useRef)(pathname);
    const previous = (0, react_1.useRef)({ compact, mode: 'automatic', inspector: false });
    const inspector = !!showInspector && inspectors.length > 0 && !dismissed;
    const overlay = preferredSplitBehavior === 'overlay' || preferredDisplayMode.includes('Over');
    const displace = preferredSplitBehavior === 'displace' || preferredDisplayMode === 'twoDisplaceSecondary';
    const sidebars = expanded && !compact && columns.length > 0;
    const fitsBoth = width >= primaryWidth + supplementaryWidth + (overlay || displace ? 0 : detailWidth);
    const both = sidebars && columns.length === 2 && fitsBoth && !preferredDisplayMode.startsWith('one');
    const active = selected === 'supplementary' && columns.length < 2 ? 'primary' : selected;
    const primary = columns.length > 0 &&
        (compact ? active === 'primary' : sidebars && (both || active !== 'supplementary'));
    const supplementary = columns.length > 1 && (compact ? active === 'supplementary' : sidebars && (both || !primary));
    const sideWidth = (primary ? primaryWidth : 0) + (supplementary ? supplementaryWidth : 0);
    const modalInspector = inspector && (compact || width < sideWidth + detailWidth + inspectorWidth);
    const mode = !sidebars
        ? 'secondaryOnly'
        : both
            ? overlay
                ? 'twoOverSecondary'
                : displace
                    ? 'twoDisplaceSecondary'
                    : 'twoBesideSecondary'
            : overlay
                ? 'oneOverSecondary'
                : 'oneBesideSecondary';
    const show = (0, react_1.useCallback)((column) => {
        if (column === 'supplementary' && columns.length < 2)
            return;
        select(column);
        if (column !== 'secondary')
            setExpanded(true);
        else if (overlay || displace)
            setExpanded(false);
    }, [columns.length, overlay, displace]);
    (0, react_1.useImperativeHandle)(ref, () => ({ show }), [show]);
    (0, react_1.useLayoutEffect)(() => {
        setExpanded(preferredDisplayMode !== 'secondaryOnly');
    }, [preferredDisplayMode]);
    (0, react_1.useLayoutEffect)(() => {
        if (compact)
            select(topColumnForCollapsing);
    }, [compact, topColumnForCollapsing]);
    (0, react_1.useLayoutEffect)(() => {
        if (focused && lastPath.current !== pathname && (compact || overlay || displace))
            show('secondary');
        lastPath.current = pathname;
    }, [pathname, compact, overlay, displace, focused, show]);
    (0, react_1.useLayoutEffect)(() => {
        if (!showInspector)
            dismiss(false);
    }, [showInspector]);
    (0, react_1.useLayoutEffect)(() => {
        const before = previous.current;
        previous.current = { compact, mode, inspector };
        if (before.compact !== compact)
            (compact ? onCollapse : onExpand)?.(event({}));
        if (before.mode !== mode)
            onDisplayModeWillChange?.(event({ currentDisplayMode: before.mode, nextDisplayMode: mode }));
        if (before.inspector && !inspector)
            onInspectorHide?.(event({}));
    }, [compact, mode, inspector, onCollapse, onExpand, onDisplayModeWillChange, onInspectorHide]);
    const drawerOpen = compact ? primary || supplementary : sidebars && (overlay || displace);
    const initialColumn = topColumnForCollapsing === 'supplementary' && columns.length < 2
        ? 'primary'
        : topColumnForCollapsing;
    const canDismiss = compact ? active !== initialColumn : drawerOpen;
    const preventContext = (0, react_1.useContext)(native_1.PreventRemoveContext);
    const route = (0, react_1.useContext)(native_1.NavigationRouteContext);
    const intercept = focused && (canDismiss || modalInspector);
    const dismissColumn = (0, react_1.useCallback)(() => {
        if (modalInspector)
            dismiss(true);
        else
            show(compact ? initialColumn : 'secondary');
        return true;
    }, [modalInspector, show, compact, initialColumn]);
    (0, react_1.useEffect)(() => {
        if (!intercept)
            return;
        const back = react_native_1.BackHandler.addEventListener('hardwareBackPress', dismissColumn);
        return () => back.remove();
    }, [intercept, dismissColumn]);
    const trailing = primaryEdge === 'trailing';
    const visible = drawerOpen || sidebars;
    const toggleSidebar = (0, react_1.useCallback)(() => {
        if (compact)
            show(drawerOpen ? 'secondary' : 'primary');
        else {
            select('primary');
            setExpanded(!expanded);
        }
    }, [compact, drawerOpen, show, expanded]);
    // Open from the sidebar edge. Leave vertical movements and the opposite
    // direction to the detail view and the system back gesture.
    const pan = (0, react_1.useMemo)(() => {
        const sign = trailing !== react_native_1.I18nManager.isRTL ? -1 : 1;
        return react_native_1.PanResponder.create({
            onMoveShouldSetPanResponder: (e, { dx, dy }) => {
                if (!presentsWithGesture ||
                    modalInspector ||
                    !columns.length ||
                    Math.abs(dx) < 14 ||
                    Math.abs(dx) <= Math.abs(dy) * 1.5)
                    return false;
                const offset = sign === 1 ? e.nativeEvent.pageX : window.width - e.nativeEvent.pageX;
                const start = offset - dx * sign;
                return (dx * sign * (visible ? -1 : 1) > 0 &&
                    start >= 0 &&
                    start <= (visible ? Math.max(sideWidth, 48) : 48));
            },
            onPanResponderRelease: (_, { dx, vx }) => {
                if (dx * sign * (visible ? -1 : 1) > 0 && (Math.abs(dx) > 48 || Math.abs(vx) > 0.5))
                    toggleSidebar();
            },
        });
    }, [
        trailing,
        presentsWithGesture,
        modalInspector,
        columns.length,
        window.width,
        visible,
        sideWidth,
        toggleSidebar,
    ]);
    const toggle = columns.length > 0 &&
        displayModeButtonVisibility !== 'never' &&
        (displayModeButtonVisibility === 'always' || showSecondaryToggleButton !== false);
    function button(label, symbol, action) {
        return ((0, jsx_runtime_1.jsx)(react_native_1.Pressable, { accessibilityRole: "button", accessibilityLabel: label, onPress: action, style: styles.button, children: (0, jsx_runtime_1.jsx)(react_native_1.Text, { style: { fontSize: 22, color: dark ? '#e8e8ef' : '#262630' }, children: symbol }) }));
    }
    const order = trailing ? 'row-reverse' : 'row';
    const hiddenDetail = compact && (primary || supplementary);
    return ((0, jsx_runtime_1.jsxs)(WithinSplitView.Provider, { value: true, children: [intercept && preventContext && route && (0, jsx_runtime_1.jsx)(ColumnBackGuard, { onBack: dismissColumn }), (0, jsx_runtime_1.jsxs)(react_native_1.View, { ...viewProps, style: [styles.host, { backgroundColor }, style], onLayout: (e) => {
                    if (e.nativeEvent.layout.width > 0)
                        measure(e.nativeEvent.layout.width);
                    onLayout?.(e);
                }, children: [toggle && ((0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [styles.tools, { flexDirection: order, borderColor }], children: [button(visible ? 'Hide sidebar' : 'Show sidebar', '☰', toggleSidebar), columns.length === 2 &&
                                !both &&
                                button('Show supplementary', '☷', () => show('supplementary'))] })), (0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [styles.host, { flexDirection: order }], ...pan.panHandlers, children: [(0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [
                                    { flexDirection: order, backgroundColor, width: compact ? width : sideWidth },
                                    !primary && !supplementary && styles.hidden,
                                    overlay && !compact && [styles.overlay, trailing ? { end: 0 } : { start: 0 }],
                                ], children: [(0, jsx_runtime_1.jsx)(react_native_1.View, { style: [
                                            styles.column,
                                            { borderColor, width: compact ? width : primaryWidth },
                                            primaryBackgroundStyle === 'sidebar' && {
                                                backgroundColor: dark ? '#24242a' : '#f5f5fa',
                                            },
                                            !primary && styles.hidden,
                                        ], children: columns[0] }), (0, jsx_runtime_1.jsx)(react_native_1.View, { style: [
                                            styles.column,
                                            { borderColor, width: compact ? width : supplementaryWidth },
                                            !supplementary && styles.hidden,
                                        ], children: columns[1] })] }), (0, jsx_runtime_1.jsx)(react_native_1.View, { style: [displace && sidebars ? { width } : styles.host, hiddenDetail && styles.hidden], children: (0, jsx_runtime_1.jsx)(IsWithinLayoutContext_1.IsWithinLayoutContext.Provider, { value: true, children: (0, jsx_runtime_1.jsx)(Navigator_1.Slot, {}) }) }), inspector && ((0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [
                                    styles.column,
                                    { width: inspectorWidth, backgroundColor, borderColor },
                                    modalInspector && [react_native_1.StyleSheet.absoluteFill, { width, zIndex: 3 }],
                                ], children: [modalInspector && button('Close inspector', '×', () => dismiss(true)), inspectors[0]] }))] })] })] }));
}
exports.SplitView = Object.assign(SplitViewNavigator, {
    Column: SplitViewColumn,
    Inspector: SplitViewInspector,
});
const styles = react_native_1.StyleSheet.create({
    host: { flex: 1, overflow: 'hidden' },
    column: { borderEndWidth: react_native_1.StyleSheet.hairlineWidth },
    hidden: { display: 'none' },
    overlay: { position: 'absolute', top: 0, bottom: 0, zIndex: 2 },
    tools: { borderBottomWidth: react_native_1.StyleSheet.hairlineWidth },
    button: { height: 44, width: 48, alignItems: 'center', justifyContent: 'center' },
});
//# sourceMappingURL=index.harmony.js.map