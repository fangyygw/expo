"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaterialTopTabBar = MaterialTopTabBar;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_native_1 = require("react-native");
const native_1 = require("../../native");
function MaterialTopTabBar({ state, navigation, descriptors, jumpTo, position, layout, }) {
    const { colors } = (0, native_1.useTheme)();
    const { direction } = (0, native_1.useLocale)();
    const scroll = (0, react_1.useRef)(null);
    const [frames, setFrames] = (0, react_1.useState)({});
    const { routes, index } = state;
    const current = routes[index];
    const options = descriptors[current.key].options;
    const frame = frames[current.key];
    const scrollable = options.tabBarScrollEnabled === true;
    (0, react_1.useEffect)(() => {
        if (scrollable && frame)
            scroll.current?.scrollTo({
                x: Math.max(0, frame.x - (layout.width - frame.width) / 2),
                animated: true,
            });
    }, [scrollable, frame, layout.width]);
    const getTabWidth = (i) => frames[routes[i].key]?.width ?? layout.width / routes.length;
    const indicatorStyle = [{ backgroundColor: colors.primary }, options.tabBarIndicatorStyle];
    const interpolator = routes.map((_, i) => i);
    const left = routes.map((route, i) => frames[route.key]?.x ?? i * getTabWidth(i));
    const widths = routes.map((_, i) => getTabWidth(i));
    const interpolate = (values) => values.length === 1
        ? values[0]
        : position.interpolate({
            inputRange: interpolator,
            outputRange: values,
            extrapolate: 'clamp',
        });
    const indicatorProps = {
        state,
        position,
        layout,
        direction,
        getTabWidth,
        jumpTo,
        style: indicatorStyle,
        gap: options.tabBarGap ?? 0,
        width: getTabWidth(index),
    };
    const content = ((0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [
            styles.row,
            { direction, gap: options.tabBarGap },
            options.tabBarContentContainerStyle,
        ], children: [routes.map((route, i) => {
                const focused = index === i;
                const props = descriptors[route.key].options;
                const color = focused
                    ? (options.tabBarActiveTintColor ?? colors.primary)
                    : (options.tabBarInactiveTintColor ?? colors.text);
                const label = typeof props.tabBarLabel === 'string' ? props.tabBarLabel : (props.title ?? route.name);
                return ((0, jsx_runtime_1.jsxs)(react_native_1.Pressable, { accessibilityRole: "tab", accessibilityState: { selected: focused }, testID: props.tabBarButtonTestID, accessibilityLabel: props.tabBarAccessibilityLabel ?? label, onLayout: ({ nativeEvent: { layout: next } }) => {
                        setFrames((old) => old[route.key]?.width === next.width && old[route.key]?.x === next.x
                            ? old
                            : { ...old, [route.key]: next });
                    }, onPress: () => {
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });
                        if (!event.defaultPrevented && !focused)
                            jumpTo(route.key);
                    }, onLongPress: () => navigation.emit({ type: 'tabLongPress', target: route.key }), style: ({ pressed }) => [
                        styles.tab,
                        !scrollable && styles.fill,
                        options.tabBarItemStyle,
                        pressed && {
                            backgroundColor: options.tabBarPressColor,
                            opacity: options.tabBarPressOpacity ?? 0.65,
                        },
                    ], children: [props.tabBarShowIcon !== false && props.tabBarIcon?.({ focused, color }), props.tabBarShowLabel !== false &&
                            (typeof props.tabBarLabel === 'function' ? (props.tabBarLabel({ focused, color, children: label })) : ((0, jsx_runtime_1.jsx)(react_native_1.Text, { allowFontScaling: props.tabBarAllowFontScaling, style: [styles.label, { color }, props.tabBarLabelStyle], children: label }))), props.tabBarBadge && (0, jsx_runtime_1.jsx)(react_native_1.View, { style: styles.badge, children: props.tabBarBadge() })] }, route.key));
            }), (0, jsx_runtime_1.jsx)(react_native_1.View, { pointerEvents: "none", style: [react_native_1.StyleSheet.absoluteFill, options.tabBarIndicatorContainerStyle], children: options.tabBarIndicator ? (options.tabBarIndicator(indicatorProps)) : ((0, jsx_runtime_1.jsx)(react_native_1.Animated.View, { style: [
                        styles.indicator,
                        { left: interpolate(left), width: interpolate(widths) },
                        ...indicatorStyle,
                    ] })) })] }));
    return ((0, jsx_runtime_1.jsx)(react_native_1.View, { style: [{ backgroundColor: colors.card }, options.tabBarStyle], children: scrollable ? ((0, jsx_runtime_1.jsx)(react_native_1.ScrollView, { ref: scroll, horizontal: true, showsHorizontalScrollIndicator: false, bounces: options.tabBarBounces, children: content })) : (content) }));
}
const styles = react_native_1.StyleSheet.create({
    row: { flexDirection: 'row' },
    fill: { flex: 1 },
    tab: {
        minHeight: 48,
        paddingHorizontal: 12,
        paddingVertical: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    label: { fontSize: 14, textAlign: 'center', margin: 4 },
    badge: { position: 'absolute', top: 4, end: 4 },
    indicator: { position: 'absolute', bottom: 0, height: 2 },
});
//# sourceMappingURL=MaterialTopTabBar.harmony.js.map