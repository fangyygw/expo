import { Fragment } from 'react';

import { Column as ArkColumn, Divider as ArkDivider, Text as ArkText } from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { readArkTheme, transformUniversalModifiers } from '../HarmonyControls';
import { extractFieldSectionSlots } from './FieldSectionSlots';
import type { FieldSectionProps } from './types';

/**
 * HarmonyOS implementation of `FieldGroup.Section`, backed by `@expo/ui/ark-ui`
 * `Column` + `Divider` + `Text` within the single native ArkUI tree.
 */
export const FieldSection = defineArkComposite<FieldSectionProps>(
  'Universal.FieldSection',
  (props, ctx) => {
    if (props.hidden) return null;
    const theme = readArkTheme(ctx);
    const isDark = theme.isDark;
    const { header, footer, rows } = extractFieldSectionSlots(props.children);
    const userMods = transformUniversalModifiers(props.style, props, props.modifiers);
    const secondaryColor = isDark ? '#a1a1aa' : '#71717a';

    const headerNode =
      header != null ? (
        typeof header === 'string' || typeof header === 'number' ? (
          <ArkText fontSize={13} fontWeight="medium" fontColor={secondaryColor}>
            {String(header)}
          </ArkText>
        ) : (
          header
        )
      ) : props.title ? (
        <ArkText
          fontSize={props.titleUppercase ? 13 : 14}
          fontWeight="medium"
          fontColor={isDark ? '#e4e4e7' : '#18181b'}
          letterSpacing={props.titleUppercase ? 0.5 : undefined}
          textCase={props.titleUppercase ? 'upperCase' : 'normal'}>
          {props.title}
        </ArkText>
      ) : null;

    const footerNode =
      footer != null ? (
        typeof footer === 'string' || typeof footer === 'number' ? (
          <ArkText fontSize={12} fontColor={secondaryColor}>
            {String(footer)}
          </ArkText>
        ) : (
          footer
        )
      ) : null;

    return (
      <ArkColumn space={0} modifiers={[ArkModifiers.width('100%'), ...userMods]}>
        {headerNode ? (
          <ArkColumn
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding({ left: 16, right: 16, bottom: 10 }),
            ]}>
            {headerNode}
          </ArkColumn>
        ) : null}
        {rows.length > 0 ? (
          <ArkColumn
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.backgroundColor(isDark ? '#18181b' : '#ffffff'),
              ArkModifiers.borderRadius(12),
              ArkModifiers.border({
                width: 1,
                color: isDark ? '#27272a' : '#e4e4e7',
                radius: 12,
              }),
              ArkModifiers.clip(true),
            ]}>
            {rows.map((child, index) => (
              <Fragment key={index}>
                <ArkColumn
                  justifyContent="center"
                  modifiers={[
                    ArkModifiers.width('100%'),
                    ArkModifiers.padding({ horizontal: 16, vertical: 12 }),
                  ]}>
                  {child}
                </ArkColumn>
                {index < rows.length - 1 ? (
                  <ArkDivider color={isDark ? '#27272a' : '#e4e4e7'} strokeWidth={1} />
                ) : null}
              </Fragment>
            ))}
          </ArkColumn>
        ) : null}
        {footerNode ? (
          <ArkColumn
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding({ left: 16, right: 16, top: 10 }),
            ]}>
            {footerNode}
          </ArkColumn>
        ) : null}
      </ArkColumn>
    );
  }
);
