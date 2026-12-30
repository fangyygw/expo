import type { ReactNode } from 'react';
import type { ColorValue } from 'react-native';

import { Column as ArkColumn, Row as ArkRow, Text as ArkText } from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { ArkThemeScope, defineArkComposite } from '../../ark-ui/runtime';
import { readArkTheme, transformUniversalModifiers } from '../HarmonyControls';
import type { UniversalBaseProps } from '../types';
import { extractListItemSlots } from './ListItemSlots';
import type { ListItemProps } from './types';

function renderSlotNode(
  node: ReactNode,
  color: ColorValue,
  fontSize: number
): ReactNode {
  if (typeof node === 'string' || typeof node === 'number') {
    return (
      <ArkText fontSize={fontSize} fontColor={color}>
        {String(node)}
      </ArkText>
    );
  }
  if (Array.isArray(node)) {
    // Merge consecutive text/number chunks (e.g. <ListItem>Item {count}</ListItem>) onto a single line.
    const merged: ReactNode[] = [];
    let textBuf = '';
    const flushText = () => {
      if (textBuf.length > 0) {
        merged.push(
          <ArkText key={`t_${merged.length}`} fontSize={fontSize} fontColor={color}>
            {textBuf}
          </ArkText>
        );
        textBuf = '';
      }
    };
    for (let i = 0; i < node.length; i++) {
      const child = node[i];
      if (child == null || typeof child === 'boolean') continue;
      if (typeof child === 'string' || typeof child === 'number') {
        textBuf += String(child);
      } else {
        flushText();
        merged.push(
          <ArkThemeScope key={`e_${i}`} theme={{ contentColor: color }}>
            {child}
          </ArkThemeScope>
        );
      }
    }
    flushText();
    if (merged.length === 0) return null;
    if (merged.length === 1) return merged[0];
    return (
      <ArkRow space={4} alignItems="center">
        {merged}
      </ArkRow>
    );
  }
  return <ArkThemeScope theme={{ contentColor: color }}>{node}</ArkThemeScope>;
}

export const ListItem = defineArkComposite<ListItemProps>(
  'Universal.ListItem',
  (props, ctx) => {
    const anyProps = props as ListItemProps & Partial<UniversalBaseProps>;
    if (anyProps.hidden) return null;
    const theme = readArkTheme(ctx);
    const {
      children,
      leading: leadingProp,
      trailing: trailingProp,
      supportingText,
      colors,
    } = props;

    const slots = extractListItemSlots(children);
    const leading = slots.leading ?? leadingProp;
    const trailing = slots.trailing ?? trailingProp;
    const supporting = slots.supporting ?? supportingText;

    const mainColor: ColorValue = colors?.contentColor ?? (theme.isDark ? '#ffffff' : '#1d1d1f');
    const supportingColor: ColorValue =
      colors?.supportingContentColor ?? (theme.isDark ? '#a1a1aa' : '#6b7280');
    const leadingColor: ColorValue = colors?.leadingContentColor ?? mainColor;
    const trailingColor: ColorValue = colors?.trailingContentColor ?? mainColor;

    const baseMods = [
      ...(ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')]),
      ArkModifiers.padding({ vertical: 12, horizontal: 16 }),
      ...(colors?.containerColor != null
        ? [ArkModifiers.backgroundColor(colors.containerColor)]
        : []),
    ];
    const userMods = transformUniversalModifiers(anyProps.style, anyProps, props.modifiers);

    return (
      <ArkRow space={12} alignItems="center" modifiers={[...baseMods, ...userMods]}>
        {leading != null ? (
          <ArkRow alignItems="center">{renderSlotNode(leading, leadingColor, 15)}</ArkRow>
        ) : null}
        <ArkColumn space={2} alignItems="start" modifiers={[ArkModifiers.layoutWeight(1)]}>
          {renderSlotNode(slots.headline, mainColor, 15)}
          {supporting != null ? renderSlotNode(supporting, supportingColor, 13) : null}
        </ArkColumn>
        {trailing != null ? (
          <ArkRow alignItems="center">{renderSlotNode(trailing, trailingColor, 14)}</ArkRow>
        ) : null}
      </ArkRow>
    );
  }
);

export * from './types';
