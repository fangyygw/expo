"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NativeTabsView = NativeTabsView;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_native_1 = require("react-native");
const react_native_safe_area_context_1 = require("react-native-safe-area-context");
const icon_1 = require("./utils/icon");
function TabButton({ tab, selected, count, onPress, }) {
    const { options, name } = tab;
    const dark = (0, react_native_1.useColorScheme)() === 'dark';
    const icon = (0, icon_1.useAwaitedScreensIcon)(selected ? (options.selectedIcon ?? options.icon) : options.icon);
    const imageSource = icon && 'src' in icon ? icon.src : undefined;
    const title = options.title ?? name;
    const mode = options.labelVisibilityMode;
    const showLabel = mode !== 'unlabeled' && (selected || (mode !== 'selected' && (mode !== 'auto' || count <= 3)));
    const inactive = dark ? '#b3b3b3' : '#64646b';
    const active = options.tintColor ?? (dark ? '#6cb6ff' : '#0063d1');
    const tint = selected
        ? (options.selectedIconColor ?? options.iconColor ?? active)
        : (options.iconColor ?? inactive);
    const dot = options.badgeValue === ' ';
    const badgeColor = selected
        ? (options.selectedBadgeBackgroundColor ?? options.badgeBackgroundColor)
        : options.badgeBackgroundColor;
    return ((0, jsx_runtime_1.jsx)(react_native_1.Pressable, { accessibilityRole: "tab", accessibilityState: { selected, disabled: options.disabled }, accessibilityLabel: options.tabBarItemAccessibilityLabel ?? (title || name), testID: options.tabBarItemTestID, onPress: onPress, style: ({ pressed }) => [
            styles.button,
            {
                opacity: options.disabled ? 0.4 : pressed ? 0.7 : 1,
                backgroundColor: pressed ? options.rippleColor : undefined,
            },
        ], children: (0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [
                styles.indicator,
                !imageSource && styles.labelRow,
                selected &&
                    !options.disableIndicator && {
                    backgroundColor: options.indicatorColor ?? (dark ? '#233953' : '#e4efff'),
                },
            ], children: [!!imageSource && ((0, jsx_runtime_1.jsx)(react_native_1.Image, { source: imageSource, resizeMode: "contain", style: {
                        width: 24,
                        height: 24,
                        tintColor: icon && 'renderingMode' in icon && icon.renderingMode === 'original'
                            ? undefined
                            : tint,
                    } })), showLabel && !!title && ((0, jsx_runtime_1.jsx)(react_native_1.Text, { numberOfLines: 1, style: [
                        styles.title,
                        { color: inactive },
                        options.labelStyle,
                        selected && { color: active },
                        selected && options.selectedLabelStyle,
                    ], children: title })), !!options.badgeValue && ((0, jsx_runtime_1.jsx)(react_native_1.View, { style: [
                        styles.badge,
                        !!imageSource && styles.iconBadge,
                        { backgroundColor: badgeColor ?? '#d62338' },
                        dot && styles.dot,
                    ], children: !dot && ((0, jsx_runtime_1.jsx)(react_native_1.Text, { style: { color: options.badgeTextColor ?? 'white', fontSize: 11 }, children: options.badgeValue })) }))] }) }));
}
// RNOH does not implement the iOS/Android screens tabs host. Keep the original
// router, screen descriptors and navigation events, including prevented presses.
function NativeTabsView({ tabs, focusedIndex, provenance, onTabChange, hidden, }) {
    const insets = (0, react_native_safe_area_context_1.useSafeAreaInsets)();
    const dark = (0, react_native_1.useColorScheme)() === 'dark';
    const current = tabs[focusedIndex]?.options;
    return ((0, jsx_runtime_1.jsxs)(react_native_1.View, { style: styles.fill, children: [tabs.map((tab, index) => ((0, jsx_runtime_1.jsx)(react_native_1.View, { style: [styles.fill, tab.options.contentStyle, index !== focusedIndex && styles.hidden], pointerEvents: index === focusedIndex ? 'auto' : 'none', accessibilityElementsHidden: index !== focusedIndex, importantForAccessibility: index === focusedIndex ? 'auto' : 'no-hide-descendants', children: tab.contentRenderer() }, tab.routeKey))), !hidden && ((0, jsx_runtime_1.jsx)(react_native_1.View, { accessibilityRole: "tablist", style: [
                    styles.bar,
                    {
                        backgroundColor: current?.backgroundColor ?? (dark ? '#171719' : 'white'),
                        borderTopColor: current?.shadowColor ?? (dark ? '#343438' : '#dedee2'),
                        paddingBottom: insets.bottom,
                        paddingLeft: insets.left,
                        paddingRight: insets.right,
                    },
                ], children: tabs.map((tab, index) => ((0, jsx_runtime_1.jsx)(TabButton, { tab: tab, selected: index === focusedIndex, count: tabs.length, onPress: () => onTabChange({
                        selectedKey: tab.routeKey,
                        provenance: provenance + 1,
                        isNativeAction: true,
                        isPrevented: !!tab.options.disabled,
                    }) }, tab.routeKey))) }))] }));
}
const styles = react_native_1.StyleSheet.create({
    fill: { flex: 1 },
    hidden: { display: 'none' },
    bar: { flexDirection: 'row', borderTopWidth: react_native_1.StyleSheet.hairlineWidth },
    button: {
        flex: 1,
        minHeight: 56,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 4,
    },
    indicator: {
        minWidth: 48,
        maxWidth: '100%',
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 4,
        paddingHorizontal: 10,
        gap: 2,
    },
    labelRow: { flexDirection: 'row', gap: 5 },
    title: { fontSize: 12, fontWeight: '500', flexShrink: 1 },
    iconBadge: { position: 'absolute', top: 0, right: 0 },
    badge: {
        borderRadius: 10,
        minWidth: 16,
        minHeight: 16,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    dot: { minWidth: 8, minHeight: 8 },
});
//# sourceMappingURL=NativeTabsView.harmony.js.map