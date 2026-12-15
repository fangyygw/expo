import { requireNativeView } from 'expo';
import { Image, Pressable, processColor, View, type ImageSourcePropType } from 'react-native';
import { useUniversalLifecycle } from '../hooks';
import type { IconName, IconProps, IconSelectSpec } from './types';

const NativeControl = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');
const aliases: Record<string, string> = {
  home: 'house_fill',
  house: 'house_fill',
  'house.fill': 'house_fill',
  'star.fill': 'star_fill',
  'heart.fill': 'heart_fill',
  magnifyingglass: 'magnifyingglass',
  'gearshape.fill': 'gearshape_fill',
};

function resolveIcon(source: IconName): string | ImageSourcePropType | undefined {
  if (source && typeof source === 'object' && ('harmony' in source || 'ios' in source))
    return source.harmony ?? source.ios;
  return source as ImageSourcePropType | string;
}

export function Icon({
  name,
  size = 24,
  color,
  style,
  testID,
  hidden,
  disabled,
  onPress,
  onAppear,
  onDisappear,
  accessibilityLabel,
}: IconProps) {
  useUniversalLifecycle(onAppear, onDisappear);
  if (hidden) return null;
  const source = resolveIcon(name);
  if (source == null) return null;
  const dimensions = { width: size, height: size };
  const processed = processColor(color);
  const tint =
    typeof processed === 'number'
      ? '#' + (processed >>> 0).toString(16).padStart(8, '0')
      : undefined;
  const content =
    typeof source === 'string' ? (
      <NativeControl
        kind="icon"
        iconSize={size}
        glyph={aliases[source] ?? source.replace(/\./g, '_')}
        tint={tint}
        style={dimensions}
      />
    ) : (
      <Image source={source} resizeMode="contain" style={[dimensions, { tintColor: color }]} />
    );
  return onPress ? (
    <Pressable
      testID={testID}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={style}>
      {content}
    </Pressable>
  ) : (
    <View
      testID={testID}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={style}>
      {content}
    </View>
  );
}
Icon.select = (spec: IconSelectSpec): string | ImageSourcePropType => spec.harmony ?? spec.ios;
export * from './types';
