import type { ImageSourcePropType } from 'react-native';

import { Image as ArkImage, SymbolGlyph as ArkSymbolGlyph } from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { readArkTheme, transformUniversalModifiers } from '../HarmonyControls';
import type { IconName, IconProps, IconSelectSpec } from './types';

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
  if (source && typeof source === 'object') {
    if ('harmony' in source || 'ios' in source || 'android' in source) {
      return (source as { harmony?: string | ImageSourcePropType; ios?: string | ImageSourcePropType }).harmony ??
        (source as { ios?: string | ImageSourcePropType }).ios;
    }
  }
  return source as ImageSourcePropType | string;
}

const IconBase = defineArkComposite<IconProps>(
  'Universal.Icon',
  (props, ctx) => {
    if (props.hidden) return null;
    const source = resolveIcon(props.name);
    if (source == null) return null;
    const theme = readArkTheme(ctx);
    const iconSize = props.size ?? 24;
    const effectiveColor = props.color ?? theme.contentColor;
    const mods = transformUniversalModifiers(props.style, props, props.modifiers);

    if (typeof source === 'string') {
      const glyph = aliases[source] ?? source.replace(/\./g, '_');
      return (
        <ArkSymbolGlyph
          name={glyph}
          fontSize={iconSize}
          fontColor={effectiveColor ?? (theme.isDark ? '#ffffff' : '#1d1d1f')}
          accessibilityLabel={props.accessibilityLabel}
          modifiers={mods}
        />
      );
    }

    return (
      <ArkImage
        source={source as string | { uri: string } | number}
        objectFit="contain"
        renderMode={effectiveColor != null ? 'template' : 'original'}
        fillColor={effectiveColor}
        accessibilityLabel={props.accessibilityLabel}
        modifiers={[ArkModifiers.size({ width: iconSize, height: iconSize }), ...mods]}
      />
    );
  },
  { matchContents: true }
);

export const Icon = Object.assign(IconBase, {
  select: (spec: IconSelectSpec): string | ImageSourcePropType => spec.harmony ?? spec.ios,
});

export * from './types';
