import { Children, Fragment, isValidElement, type ReactNode } from 'react';

import {
  Column as ArkColumn,
  List as ArkList,
  ListItem as ArkListItem,
  Refresh as ArkRefresh,
} from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { transformUniversalModifiers } from '../HarmonyControls';
import type { UniversalBaseProps } from '../types';
import type { ListProps } from './types';

function flattenListChildren(children: ReactNode): Array<{ key: string | number; node: ReactNode }> {
  const items: Array<{ key: string | number; node: ReactNode }> = [];
  let idx = 0;
  const visit = (child: ReactNode, keyPrefix: string): void => {
    if (child == null || typeof child === 'boolean') return;
    if (Array.isArray(child)) {
      for (const c of child) visit(c, keyPrefix);
      return;
    }
    if (isValidElement(child) && child.type === Fragment) {
      const frag = child.props as { children?: ReactNode };
      const nextPrefix = child.key != null ? `${keyPrefix}${String(child.key)}/` : keyPrefix;
      Children.forEach(frag.children, (c) => visit(c, nextPrefix));
      return;
    }
    const rawKey = isValidElement(child) && child.key != null ? String(child.key) : String(idx);
    idx += 1;
    items.push({ key: `${keyPrefix}${rawKey}`, node: child });
  };
  visit(children, '');
  return items;
}

export const List = defineArkComposite<ListProps>('Universal.List', (props, ctx) => {
  const anyProps = props as ListProps & Partial<UniversalBaseProps>;
  if (anyProps.hidden) return null;
  const mods = transformUniversalModifiers(anyProps.style, anyProps, props.modifiers, {
    skipOnPress: true,
  });
  const defaultWidth = ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')];

  // Inside an unbounded vertical matchContents Host without pull-to-refresh,
  // use ArkUI Column so the list auto-sizes cleanly to its children.
  if (!props.onRefresh && ctx.matchVertical) {
    return <ArkColumn modifiers={[...defaultWidth, ...mods]}>{props.children}</ArkColumn>;
  }

  const listItems = flattenListChildren(props.children).map((entry) => (
    <ArkListItem key={entry.key}>{entry.node}</ArkListItem>
  ));

  const sizeMods = ctx.matchVertical
    ? defaultWidth
    : [...defaultWidth, ArkModifiers.height('100%')];

  const listNode = (
    <ArkList edgeEffect="spring" modifiers={[...sizeMods, ...mods]}>
      {listItems}
    </ArkList>
  );

  if (!props.onRefresh) {
    return listNode;
  }

  const onRefresh = props.onRefresh;
  return (
    <ArkRefresh
      refreshing={ctx.isRefreshing()}
      refreshGen={ctx.getRefreshGen()}
      onRefreshing={() => ctx.triggerRefresh(onRefresh)}
      modifiers={sizeMods}>
      {listNode}
    </ArkRefresh>
  );
});

export * from './types';
