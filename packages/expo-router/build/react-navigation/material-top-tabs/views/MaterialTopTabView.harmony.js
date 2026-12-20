"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaterialTopTabView = MaterialTopTabView;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_native_1 = require("react-native");
const MaterialTopTabBar_1 = require("./MaterialTopTabBar");
const native_1 = require("../../native");
const TabAnimationContext_1 = require("../utils/TabAnimationContext");
// A route keeps its React state after its first visit. Removing or replacing a
// route also removes this keyed component and its lazy state.
function Scene({ descriptor, load }) {
    const [visited, setVisited] = (0, react_1.useState)(load);
    if (load && !visited)
        setVisited(true);
    return load || visited ? descriptor.render() : (descriptor.options.lazyPlaceholder?.() ?? null);
}
function MaterialTopTabView({ state, navigation, descriptors, tabBar, tabBarPosition = 'top', style, initialLayout, keyboardDismissMode = 'auto', }) {
    const { colors } = (0, native_1.useTheme)();
    const { direction } = (0, native_1.useLocale)();
    const window = (0, react_native_1.useWindowDimensions)();
    const [layout, setLayout] = (0, react_1.useState)({
        width: initialLayout?.width || window.width,
        height: initialLayout?.height || window.height,
    });
    const [dragging, setDragging] = (0, react_1.useState)(false);
    const { index, routes } = state;
    const options = descriptors[routes[index].key].options;
    const [position] = (0, react_1.useState)(() => new react_native_1.Animated.Value(index));
    const step = Math.max(1, layout.width) * (direction === 'rtl' ? -1 : 1);
    const previous = (0, react_1.useRef)(index);
    // TabRouter stays authoritative for imperative navigation, links and back.
    (0, react_1.useLayoutEffect)(() => {
        if (previous.current !== index && keyboardDismissMode === 'auto')
            react_native_1.Keyboard.dismiss();
        previous.current = index;
        if (dragging)
            return;
        if (options.animationEnabled === false) {
            position.setValue(index);
            return;
        }
        const animation = react_native_1.Animated.timing(position, {
            toValue: index,
            duration: 220,
            useNativeDriver: false,
        });
        animation.start();
        return () => animation.stop();
    }, [index, dragging, position, options.animationEnabled, keyboardDismissMode]);
    const navigate = (0, react_1.useCallback)((next) => {
        const route = routes[next];
        if (route && next !== index) {
            navigation.dispatch({ ...native_1.CommonActions.navigate(route), target: state.key });
        }
    }, [index, navigation, routes, state.key]);
    const pan = (0, react_1.useMemo)(() => {
        function finish() {
            setDragging(false);
            navigation.emit({ type: 'swipeEnd' });
        }
        return react_native_1.PanResponder.create({
            onMoveShouldSetPanResponder: (_, { dx, dy }) => options.swipeEnabled !== false &&
                Math.abs(dx) > 12 &&
                Math.abs(dx) > 1.5 * Math.abs(dy) &&
                (dx / step < 0 ? index < routes.length - 1 : index > 0),
            onPanResponderGrant: () => {
                position.stopAnimation();
                setDragging(true);
                if (keyboardDismissMode === 'on-drag')
                    react_native_1.Keyboard.dismiss();
                navigation.emit({ type: 'swipeStart' });
            },
            onPanResponderMove: (_, { dx }) => {
                position.setValue(Math.max(0, Math.min(routes.length - 1, index - Math.max(-1, Math.min(1, dx / step)))));
            },
            onPanResponderRelease: (_, { dx, vx }) => {
                if (Math.abs(dx / step) > 0.25 || (Math.abs(dx) > 12 && Math.abs(vx) > 0.5)) {
                    navigate(index - Math.sign(dx / step));
                }
                finish();
            },
            onPanResponderTerminate: finish,
        });
    }, [
        index,
        step,
        options.swipeEnabled,
        keyboardDismissMode,
        navigation,
        navigate,
        position,
        routes.length,
    ]);
    const barProps = {
        state,
        descriptors,
        navigation,
        layout,
        position,
        direction,
        jumpTo: (key) => navigate(routes.findIndex((route) => route.key === key)),
    };
    const bar = tabBar ? tabBar(barProps) : (0, jsx_runtime_1.jsx)(MaterialTopTabBar_1.MaterialTopTabBar, { ...barProps });
    const distance = Math.max(dragging ? 1 : 0, options.lazyPreloadDistance ?? 0);
    return ((0, jsx_runtime_1.jsxs)(react_native_1.View, { style: [styles.root, style], onLayout: ({ nativeEvent: { layout: next } }) => {
            if (next.width > 0 && (next.width !== layout.width || next.height !== layout.height)) {
                setLayout({ width: next.width, height: next.height });
            }
        }, children: [tabBarPosition === 'top' && bar, (0, jsx_runtime_1.jsx)(react_native_1.View, { style: styles.root, ...pan.panHandlers, children: routes.map((route, i) => {
                    const descriptor = descriptors[route.key];
                    const load = !descriptor.options.lazy ||
                        Math.abs(i - index) <= distance ||
                        state.preloadedRouteKeys.includes(route.key);
                    const translateX = position.interpolate({
                        inputRange: [0, 1],
                        outputRange: [i * step, (i - 1) * step],
                    });
                    return ((0, jsx_runtime_1.jsx)(react_native_1.Animated.View, { pointerEvents: i === index ? 'auto' : 'none', accessibilityElementsHidden: i !== index, importantForAccessibility: i === index ? 'auto' : 'no-hide-descendants', style: [
                            react_native_1.StyleSheet.absoluteFill,
                            { backgroundColor: colors.background },
                            descriptor.options.sceneStyle,
                            { transform: [{ translateX }] },
                        ], children: (0, jsx_runtime_1.jsx)(TabAnimationContext_1.TabAnimationContext.Provider, { value: { position }, children: (0, jsx_runtime_1.jsx)(Scene, { descriptor: descriptor, load: load }) }) }, route.key));
                }) }), tabBarPosition === 'bottom' && bar] }));
}
const styles = react_native_1.StyleSheet.create({ root: { flex: 1, overflow: 'hidden' } });
//# sourceMappingURL=MaterialTopTabView.harmony.js.map