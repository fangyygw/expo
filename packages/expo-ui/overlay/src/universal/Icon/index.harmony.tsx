import { requireNativeView } from 'expo';
import { Image, Pressable, processColor, View, type ImageSourcePropType } from 'react-native';

import { useHarmonyHostTheme } from '../HarmonyControls';
import { useUniversalLifecycle } from '../hooks';
import type { IconName, IconProps, IconSelectSpec } from './types';

const NativeControl = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');
const aliases: Record<string, string> = {
  home: 'house_fill',
  house: 'house_fill',
  'house.fill': 'house_fill',
  star: 'star',
  'star.fill': 'star_fill',
  heart: 'heart',
  'heart.fill': 'heart_fill',
  person: 'person',
  'person.fill': 'person_fill',
  bell: 'bell',
  'bell.fill': 'bell_fill',
  checkmark: 'checkmark',
  'checkmark.circle.fill': 'checkmark_circle_fill',
  xmark: 'xmark',
  plus: 'plus',
  trash: 'trash',
  'trash.fill': 'trash_fill',
  folder: 'folder',
  'folder.fill': 'folder_fill',
  'info.circle': 'info_circle',
  'arrow.clockwise': 'arrow_clockwise',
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
  const hostTheme = useHarmonyHostTheme();
  if (hidden) return null;
  const source = resolveIcon(name);
  if (source == null) return null;
  const dimensions = { width: size, height: size };
  const effectiveColor = color ?? hostTheme?.rawTint;
  const processed = processColor(effectiveColor);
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
      <Image
        source={source}
        resizeMode="contain"
        style={color != null ? [dimensions, { tintColor: color }] : dimensions}
      />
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
