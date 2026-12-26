import { Image, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { NativeTabsViewProps, NativeTabsViewTabItem } from './types';
import { useAwaitedScreensIcon } from './utils/icon';

function TabButton({
  tab,
  selected,
  count,
  onPress,
}: {
  tab: NativeTabsViewTabItem;
  selected: boolean;
  count: number;
  onPress: () => void;
}) {
  const { options, name } = tab;
  const dark = useColorScheme() === 'dark';
  const icon = useAwaitedScreensIcon(
    selected ? (options.selectedIcon ?? options.icon) : options.icon
  );
  const imageSource = icon && 'src' in icon ? icon.src : undefined;
  const title = options.title ?? name;
  const mode = options.labelVisibilityMode;
  const showLabel =
    mode !== 'unlabeled' && (selected || (mode !== 'selected' && (mode !== 'auto' || count <= 3)));
  const inactive = dark ? '#b3b3b3' : '#64646b';
  const active = options.tintColor ?? (dark ? '#6cb6ff' : '#0063d1');
  const tint = selected
    ? (options.selectedIconColor ?? options.iconColor ?? active)
    : (options.iconColor ?? inactive);
  const dot = options.badgeValue === ' ';
  const badgeColor = selected
    ? (options.selectedBadgeBackgroundColor ?? options.badgeBackgroundColor)
    : options.badgeBackgroundColor;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected, disabled: options.disabled }}
      accessibilityLabel={options.tabBarItemAccessibilityLabel ?? (title || name)}
      testID={options.tabBarItemTestID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          opacity: options.disabled ? 0.4 : pressed ? 0.7 : 1,
          backgroundColor: pressed ? options.rippleColor : undefined,
        },
      ]}>
      <View
        style={[
          styles.indicator,
          !imageSource && styles.labelRow,
          selected &&
            !options.disableIndicator && {
              backgroundColor: options.indicatorColor ?? (dark ? '#233953' : '#e4efff'),
            },
        ]}>
        {!!imageSource && (
          <Image
            source={imageSource}
            resizeMode="contain"
            style={{
              width: 24,
              height: 24,
              tintColor:
                icon && 'renderingMode' in icon && icon.renderingMode === 'original'
                  ? undefined
                  : tint,
            }}
          />
        )}
        {showLabel && !!title && (
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { color: inactive },
              options.labelStyle,
              selected && { color: active },
              selected && options.selectedLabelStyle,
            ]}>
            {title}
          </Text>
        )}
        {!!options.badgeValue && (
          <View
            style={[
              styles.badge,
              !!imageSource && styles.iconBadge,
              { backgroundColor: badgeColor ?? '#d62338' },
              dot && styles.dot,
            ]}>
            {!dot && (
              <Text style={{ color: options.badgeTextColor ?? 'white', fontSize: 11 }}>
                {options.badgeValue}
              </Text>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

// RNOH does not implement the iOS/Android screens tabs host. Keep the original
// router, screen descriptors and navigation events, including prevented presses.
export function NativeTabsView({
  tabs,
  focusedIndex,
  provenance,
  onTabChange,
  hidden,
}: NativeTabsViewProps) {
  const insets = useSafeAreaInsets();
  const dark = useColorScheme() === 'dark';
  const current = tabs[focusedIndex]?.options;
  return (
    <View style={styles.fill}>
      {tabs.map((tab, index) => (
        <View
          key={tab.routeKey}
          style={[styles.fill, tab.options.contentStyle, index !== focusedIndex && styles.hidden]}
          pointerEvents={index === focusedIndex ? 'auto' : 'none'}
          accessibilityElementsHidden={index !== focusedIndex}
          importantForAccessibility={index === focusedIndex ? 'auto' : 'no-hide-descendants'}>
          {tab.contentRenderer()}
        </View>
      ))}
      {!hidden && (
        <View
          accessibilityRole="tablist"
          style={[
            styles.bar,
            {
              backgroundColor: current?.backgroundColor ?? (dark ? '#171719' : 'white'),
              borderTopColor: current?.shadowColor ?? (dark ? '#343438' : '#dedee2'),
              paddingBottom: insets.bottom,
              paddingLeft: insets.left,
              paddingRight: insets.right,
            },
          ]}>
          {tabs.map((tab, index) => (
            <TabButton
              key={tab.routeKey}
              tab={tab}
              selected={index === focusedIndex}
              count={tabs.length}
              onPress={() =>
                onTabChange({
                  selectedKey: tab.routeKey,
                  provenance: provenance + 1,
                  isNativeAction: true,
                  isPrevented: !!tab.options.disabled,
                })
              }
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: 'none' },
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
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
