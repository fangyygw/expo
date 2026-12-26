'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutRectangle,
} from 'react-native';

import { useLocale, useTheme, type ParamListBase, type TabNavigationState } from '../../native';
import type { MaterialTopTabDescriptorMap, MaterialTopTabNavigationHelpers } from '../types';

type Props = {
  state: TabNavigationState<ParamListBase>;
  navigation: MaterialTopTabNavigationHelpers;
  descriptors: MaterialTopTabDescriptorMap;
  jumpTo: (key: string) => void;
  position: Animated.Value;
  layout: { width: number; height: number };
};

export function MaterialTopTabBar({
  state,
  navigation,
  descriptors,
  jumpTo,
  position,
  layout,
}: Props) {
  const { colors } = useTheme();
  const { direction } = useLocale();
  const scroll = useRef<ScrollView>(null);
  const [frames, setFrames] = useState<Record<string, LayoutRectangle>>({});
  const { routes, index } = state;
  const current = routes[index]!;
  const options = descriptors[current.key]!.options;
  const frame = frames[current.key];
  const scrollable = options.tabBarScrollEnabled === true;
  useEffect(() => {
    if (scrollable && frame)
      scroll.current?.scrollTo({
        x: Math.max(0, frame.x - (layout.width - frame.width) / 2),
        animated: true,
      });
  }, [scrollable, frame, layout.width]);

  const getTabWidth = (i: number) => frames[routes[i]!.key]?.width ?? layout.width / routes.length;
  const indicatorStyle = [{ backgroundColor: colors.primary }, options.tabBarIndicatorStyle];
  const interpolator = routes.map((_, i) => i);
  const left = routes.map((route, i) => frames[route.key]?.x ?? i * getTabWidth(i));
  const widths = routes.map((_, i) => getTabWidth(i));
  const interpolate = (values: number[]) =>
    values.length === 1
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
  const content = (
    <View
      style={[
        styles.row,
        { direction, gap: options.tabBarGap },
        options.tabBarContentContainerStyle,
      ]}>
      {routes.map((route, i) => {
        const focused = index === i;
        const props = descriptors[route.key]!.options;
        const color = focused
          ? (options.tabBarActiveTintColor ?? colors.primary)
          : (options.tabBarInactiveTintColor ?? colors.text);
        const label =
          typeof props.tabBarLabel === 'string' ? props.tabBarLabel : (props.title ?? route.name);
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            testID={props.tabBarButtonTestID}
            accessibilityLabel={props.tabBarAccessibilityLabel ?? label}
            onLayout={({ nativeEvent: { layout: next } }) => {
              setFrames((old) =>
                old[route.key]?.width === next.width && old[route.key]?.x === next.x
                  ? old
                  : { ...old, [route.key]: next }
              );
            }}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented && !focused) jumpTo(route.key);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            style={({ pressed }) => [
              styles.tab,
              !scrollable && styles.fill,
              options.tabBarItemStyle,
              pressed && {
                backgroundColor: options.tabBarPressColor,
                opacity: options.tabBarPressOpacity ?? 0.65,
              },
            ]}>
            {props.tabBarShowIcon !== false && props.tabBarIcon?.({ focused, color })}
            {props.tabBarShowLabel !== false &&
              (typeof props.tabBarLabel === 'function' ? (
                props.tabBarLabel({ focused, color, children: label })
              ) : (
                <Text
                  allowFontScaling={props.tabBarAllowFontScaling}
                  style={[styles.label, { color }, props.tabBarLabelStyle]}>
                  {label}
                </Text>
              ))}
            {props.tabBarBadge && <View style={styles.badge}>{props.tabBarBadge()}</View>}
          </Pressable>
        );
      })}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, options.tabBarIndicatorContainerStyle]}>
        {options.tabBarIndicator ? (
          options.tabBarIndicator(indicatorProps)
        ) : (
          <Animated.View
            style={[
              styles.indicator,
              { left: interpolate(left), width: interpolate(widths) },
              ...indicatorStyle,
            ]}
          />
        )}
      </View>
    </View>
  );
  return (
    <View style={[{ backgroundColor: colors.card }, options.tabBarStyle]}>
      {scrollable ? (
        <ScrollView
          ref={scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          bounces={options.tabBarBounces}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}
const styles = StyleSheet.create({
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
