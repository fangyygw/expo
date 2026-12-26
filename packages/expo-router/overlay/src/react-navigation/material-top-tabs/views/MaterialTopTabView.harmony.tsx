'use client';

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { MaterialTopTabBar } from './MaterialTopTabBar';
import {
  CommonActions,
  useLocale,
  useTheme,
  type ParamListBase,
  type TabNavigationState,
} from '../../native';
import type {
  MaterialTopTabDescriptor,
  MaterialTopTabDescriptorMap,
  MaterialTopTabNavigationConfig,
  MaterialTopTabNavigationHelpers,
} from '../types';
import { TabAnimationContext } from '../utils/TabAnimationContext';

type Props = MaterialTopTabNavigationConfig & {
  state: TabNavigationState<ParamListBase>;
  navigation: MaterialTopTabNavigationHelpers;
  descriptors: MaterialTopTabDescriptorMap;
  style?: StyleProp<ViewStyle>;
  tabBarPosition?: 'top' | 'bottom';
  keyboardDismissMode?: 'none' | 'on-drag' | 'auto';
  initialLayout?: { width?: number; height?: number };
};

// A route keeps its React state after its first visit. Removing or replacing a
// route also removes this keyed component and its lazy state.
function Scene({ descriptor, load }: { descriptor: MaterialTopTabDescriptor; load: boolean }) {
  const [visited, setVisited] = useState(load);
  if (load && !visited) setVisited(true);
  return load || visited ? descriptor.render() : (descriptor.options.lazyPlaceholder?.() ?? null);
}

export function MaterialTopTabView({
  state,
  navigation,
  descriptors,
  tabBar,
  tabBarPosition = 'top',
  style,
  initialLayout,
  keyboardDismissMode = 'auto',
}: Props) {
  const { colors } = useTheme();
  const { direction } = useLocale();
  const window = useWindowDimensions();
  const [layout, setLayout] = useState({
    width: initialLayout?.width || window.width,
    height: initialLayout?.height || window.height,
  });
  const [dragging, setDragging] = useState(false);
  const { index, routes } = state;
  const options = descriptors[routes[index]!.key]!.options;
  const [position] = useState(() => new Animated.Value(index));
  const step = Math.max(1, layout.width) * (direction === 'rtl' ? -1 : 1);
  const previous = useRef(index);

  // TabRouter stays authoritative for imperative navigation, links and back.
  useLayoutEffect(() => {
    if (previous.current !== index && keyboardDismissMode === 'auto') Keyboard.dismiss();
    previous.current = index;
    if (dragging) return;
    if (options.animationEnabled === false) {
      position.setValue(index);
      return;
    }
    const animation = Animated.timing(position, {
      toValue: index,
      duration: 220,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [index, dragging, position, options.animationEnabled, keyboardDismissMode]);

  const navigate = useCallback(
    (next: number) => {
      const route = routes[next];
      if (route && next !== index) {
        navigation.dispatch({ ...CommonActions.navigate(route), target: state.key });
      }
    },
    [index, navigation, routes, state.key]
  );
  const pan = useMemo(() => {
    function finish() {
      setDragging(false);
      navigation.emit({ type: 'swipeEnd' });
    }

    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        options.swipeEnabled !== false &&
        Math.abs(dx) > 12 &&
        Math.abs(dx) > 1.5 * Math.abs(dy) &&
        (dx / step < 0 ? index < routes.length - 1 : index > 0),
      onPanResponderGrant: () => {
        position.stopAnimation();
        setDragging(true);
        if (keyboardDismissMode === 'on-drag') Keyboard.dismiss();
        navigation.emit({ type: 'swipeStart' });
      },
      onPanResponderMove: (_, { dx }) => {
        position.setValue(
          Math.max(0, Math.min(routes.length - 1, index - Math.max(-1, Math.min(1, dx / step))))
        );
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
    jumpTo: (key: string) => navigate(routes.findIndex((route) => route.key === key)),
  };
  const bar = tabBar ? tabBar(barProps) : <MaterialTopTabBar {...barProps} />;
  const distance = Math.max(dragging ? 1 : 0, options.lazyPreloadDistance ?? 0);
  return (
    <View
      style={[styles.root, style]}
      onLayout={({ nativeEvent: { layout: next } }) => {
        if (next.width > 0 && (next.width !== layout.width || next.height !== layout.height)) {
          setLayout({ width: next.width, height: next.height });
        }
      }}>
      {tabBarPosition === 'top' && bar}
      <View style={styles.root} {...pan.panHandlers}>
        {routes.map((route, i) => {
          const descriptor = descriptors[route.key]!;
          const load =
            !descriptor.options.lazy ||
            Math.abs(i - index) <= distance ||
            state.preloadedRouteKeys.includes(route.key);
          const translateX = position.interpolate({
            inputRange: [0, 1],
            outputRange: [i * step, (i - 1) * step],
          });
          return (
            <Animated.View
              key={route.key}
              pointerEvents={i === index ? 'auto' : 'none'}
              accessibilityElementsHidden={i !== index}
              importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: colors.background },
                descriptor.options.sceneStyle,
                { transform: [{ translateX }] },
              ]}>
              <TabAnimationContext.Provider value={{ position }}>
                <Scene descriptor={descriptor} load={load} />
              </TabAnimationContext.Provider>
            </Animated.View>
          );
        })}
      </View>
      {tabBarPosition === 'bottom' && bar}
    </View>
  );
}
const styles = StyleSheet.create({ root: { flex: 1, overflow: 'hidden' } });
