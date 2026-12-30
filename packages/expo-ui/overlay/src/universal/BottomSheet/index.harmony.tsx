import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Dimensions, StyleSheet, useColorScheme, useWindowDimensions } from 'react-native';

import {
  Column as ArkColumn,
  Host as ArkHost,
  RNHostView as ArkRNHostView,
  Sheet as ArkSheet,
  type ArkSheetDetent,
} from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { ArkThemeScope, type ArkExpandContext } from '../../ark-ui/runtime';
import {
  readArkTheme,
  transformUniversalModifiers,
  useHarmonyHostTheme,
} from '../HarmonyControls';
import type { BottomSheetProps, SnapPoint } from './types';
import { resolveContentPadding } from './utils';

function resolveDetent(point: SnapPoint): ArkSheetDetent | null {
  if (point === 'half') return 'medium';
  if (point === 'full') return 'large';
  if ('fraction' in point) {
    const f = point.fraction;
    return Number.isFinite(f) && f > 0 ? Math.min(1, f) : null;
  }
  const h = point.height;
  // ArkSheet treats numbers > 1 directly as vp height.
  return Number.isFinite(h) && h > 1 ? Math.round(h) : null;
}

function shouldRenderAsArkTree(node: ReactNode): boolean {
  let hasArk = false;
  let hasNonArkElement = false;
  const visit = (cur: ReactNode) => {
    Children.forEach(cur, (child) => {
      if (hasArk || !isValidElement(child)) return;
      if (child.type === Fragment) {
        const frag = child.props as { children?: ReactNode };
        visit(frag.children);
        return;
      }
      const t = child.type as { $$arkType?: string; $$arkExpand?: unknown; name?: string };
      if (typeof t === 'function' && (t.$$arkType || t.$$arkExpand || t.name === 'Spacer')) {
        hasArk = true;
      } else {
        hasNonArkElement = true;
      }
    });
  };
  visit(node);
  return hasArk || !hasNonArkElement;
}

function buildSheetElement(props: BottomSheetProps, isDark: boolean) {
  const {
    children,
    isPresented,
    onDismiss,
    showDragIndicator = true,
    snapPoints,
    testID,
    contentPadding,
    containerColor,
    contentColor,
    shouldDismissOnBackPress = true,
    shouldDismissOnClickOutside = true,
    scrimColor,
    modifiers,
  } = props;

  const rawDetents = (snapPoints ?? [])
    .map(resolveDetent)
    .filter((d): d is ArkSheetDetent => d !== null);
  const deduped: ArkSheetDetent[] = [];
  for (const d of rawDetents) {
    if (!deduped.includes(d)) deduped.push(d);
  }
  const detents: ArkSheetDetent[] =
    deduped.length > 3
      ? [deduped[0]!, deduped[Math.floor(deduped.length / 2)]!, deduped[deduped.length - 1]!]
      : deduped.length > 0
        ? deduped
        : ['fitContent'];
  const pad = resolveContentPadding(contentPadding, { top: 16, left: 16, bottom: 24, right: 16 });
  const userMods = transformUniversalModifiers(undefined, { testID }, modifiers, {
    skipOnPress: true,
  });

  const innerChildren =
    contentColor != null ? (
      <ArkThemeScope theme={{ contentColor }}>{children}</ArkThemeScope>
    ) : (
      children
    );

  const contentNode = shouldRenderAsArkTree(children) ? (
    <ArkColumn
      modifiers={[
        ArkModifiers.width('100%'),
        ArkModifiers.padding({
          top: pad.top,
          right: pad.right,
          bottom: pad.bottom,
          left: pad.left,
        }),
        ...(testID ? [ArkModifiers.id(testID)] : []),
      ]}>
      {innerChildren}
    </ArkColumn>
  ) : (
    <ArkRNHostView
      matchContents={{ vertical: true, horizontal: false }}
      style={{
        width: '100%',
        paddingLeft: pad.left,
        paddingTop: pad.top,
        paddingBottom: pad.bottom,
        paddingRight: pad.right,
      }}
      modifiers={testID ? [ArkModifiers.id(testID)] : undefined}>
      {children}
    </ArkRNHostView>
  );

  return (
    <ArkSheet
      isPresented={isPresented}
      detents={detents}
      dragBar={showDragIndicator}
      showClose={false}
      backgroundColor={containerColor ?? (isDark ? '#181818' : '#ffffff')}
      maskColor={scrimColor ?? '#66000000'}
      cornerRadius={24}
      dismissOnBack={shouldDismissOnBackPress}
      dismissOnOutside={shouldDismissOnClickOutside}
      onDismiss={() => {
        if (isPresented) {
          onDismiss();
        }
      }}
      modifiers={userMods}
      content={contentNode}
    />
  );
}

export function BottomSheet(props: BottomSheetProps) {
  const hostTheme = useHarmonyHostTheme();
  const systemDark = useColorScheme() === 'dark';
  const dark = hostTheme ? hostTheme.isDark : systemDark;
  const windowDims = useWindowDimensions?.() ?? Dimensions.get('window');
  const isPresentedRef = useRef(props.isPresented);
  isPresentedRef.current = props.isPresented;

  const [mounted, setMounted] = useState(props.isPresented);
  useEffect(() => {
    if (props.isPresented) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), 350);
    return () => clearTimeout(timer);
  }, [props.isPresented]);

  if (!mounted && !props.isPresented) return null;

  return (
    <ArkHost
      colorScheme={dark ? 'dark' : 'light'}
      pointerEvents="box-none"
      style={[styles.host, { width: windowDims.width }]}
      testID={props.testID}>
      {buildSheetElement(
        {
          ...props,
          onDismiss: () => {
            if (isPresentedRef.current) {
              props.onDismiss();
            }
          },
        },
        dark
      )}
    </ArkHost>
  );
}

// Allow nesting <BottomSheet> inside <Host> directly as a single-tree <ArkSheet> with zero invisible slot gap.
(BottomSheet as unknown as { $$arkExpand: (p: BottomSheetProps, ctx: ArkExpandContext) => ReactNode }).$$arkExpand =
  (props: BottomSheetProps, ctx: ArkExpandContext) => {
    const theme = readArkTheme(ctx);
    return buildSheetElement(props, theme.isDark);
  };
BottomSheet.displayName = 'Universal.BottomSheet';

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    top: 0,
    height: 0,
  },
});

export * from './types';
