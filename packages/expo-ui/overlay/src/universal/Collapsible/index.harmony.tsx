import {
  Blank as ArkBlank,
  Column as ArkColumn,
  Row as ArkRow,
  SymbolGlyph as ArkSymbolGlyph,
  Text as ArkText,
} from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { mapUniversalTextStyle, readArkTheme, transformUniversalModifiers } from '../HarmonyControls';
import type { UniversalBaseProps } from '../types';
import type { CollapsibleProps } from './types';

export const Collapsible = defineArkComposite<CollapsibleProps>(
  'Universal.Collapsible',
  (props, ctx) => {
    const anyProps = props as CollapsibleProps & Partial<UniversalBaseProps>;
    if (anyProps.hidden) return null;
    const theme = readArkTheme(ctx);
    const defaultColor = theme.isDark ? '#ffffff' : '#1d1d1f';
    const mappedLabel = mapUniversalTextStyle(props.labelStyle);
    const mods = transformUniversalModifiers(anyProps.style, anyProps, props.modifiers, {
      skipOnPress: true,
    });
    const defaultWidth = ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')];

    return (
      <ArkColumn space={6} modifiers={[...defaultWidth, ...mods]}>
        <ArkRow
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding({ vertical: 10 }),
            ...(anyProps.disabled
              ? []
              : [ArkModifiers.onClick(() => props.onOpenChange(!props.isOpen))]),
          ]}>
          <ArkText
            fontSize={mappedLabel.fontSize ?? 15}
            fontColor={mappedLabel.fontColor ?? defaultColor}
            fontWeight={mappedLabel.fontWeight ?? 'medium'}
            fontStyle={mappedLabel.fontStyle}
            fontFamily={mappedLabel.fontFamily}
            textAlign={mappedLabel.textAlign}
            lineHeight={mappedLabel.lineHeight}
            letterSpacing={mappedLabel.letterSpacing}>
            {props.label}
          </ArkText>
          <ArkBlank />
          <ArkSymbolGlyph
            name={props.isOpen ? 'chevron_up' : 'chevron_down'}
            fontSize={16}
            fontColor={defaultColor}
          />
        </ArkRow>
        {props.isOpen ? props.children : null}
      </ArkColumn>
    );
  }
);

export * from './types';
