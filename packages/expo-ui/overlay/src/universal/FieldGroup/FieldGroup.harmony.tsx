import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

import { Column as ArkColumn, Scroll as ArkScroll } from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { readArkTheme, transformUniversalModifiers } from '../HarmonyControls';
import { FieldSection } from './FieldSection.harmony';
import type { FieldGroupProps } from './types';

function isSectionElement(child: ReactNode): child is ReactElement {
  if (!isValidElement(child)) return false;
  const t = child.type as { displayName?: string };
  return child.type === FieldSection || t?.displayName === 'Universal.FieldSection';
}

function groupSections(children: ReactNode): ReactNode[] {
  const result: ReactNode[] = [];
  let buffered: ReactNode[] = [];

  const flush = () => {
    if (buffered.length === 0) return;
    result.push(
      <FieldSection key={`__implicit-section-${result.length}__`}>{buffered}</FieldSection>
    );
    buffered = [];
  };

  Children.forEach(children, (child) => {
    if (child == null || typeof child === 'boolean') return;
    if (isSectionElement(child)) {
      flush();
      result.push(child);
      return;
    }
    if (isValidElement(child) && child.type === Fragment) {
      const frag = child.props as { children?: ReactNode };
      for (const nested of groupSections(frag.children)) {
        if (isSectionElement(nested)) {
          flush();
          result.push(nested);
        } else {
          buffered.push(nested);
        }
      }
      return;
    }
    buffered.push(child);
  });

  flush();
  return result;
}

/**
 * HarmonyOS implementation of `FieldGroup`, backed by `@expo/ui/ark-ui`
 * `Scroll` + `Column` within the single native ArkUI tree.
 */
export const FieldGroup = defineArkComposite<FieldGroupProps>(
  'Universal.FieldGroup',
  (props, ctx) => {
    if (props.hidden) return null;
    const theme = readArkTheme(ctx);
    const disabled = props.disabled === true;
    const baseMods = [
      ...(ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')]),
      ArkModifiers.backgroundColor(theme.isDark ? '#09090b' : '#f4f4f5'),
    ];
    const userMods = transformUniversalModifiers(props.style, props, props.modifiers);

    const content = (
      <ArkColumn space={20} modifiers={[ArkModifiers.width('100%'), ArkModifiers.padding(16)]}>
        {groupSections(props.children)}
      </ArkColumn>
    );

    if (ctx.matchVertical) {
      return (
        <ArkColumn modifiers={[...baseMods, ...userMods]}>{content}</ArkColumn>
      );
    }

    return (
      <ArkScroll
        scrollable="vertical"
        scrollBar="auto"
        enableScrollInteraction={!disabled}
        modifiers={[...baseMods, ...userMods]}>
        {content}
      </ArkScroll>
    );
  }
);

export * from './types';
