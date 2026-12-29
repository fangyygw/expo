import { requireNativeView } from 'expo';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  processColor,
  requireNativeComponent,
  useColorScheme,
  useWindowDimensions,
  View,
  type ColorValue,
  type ViewProps,
} from 'react-native';

import type { BottomSheetProps, SnapPoint } from './types';
import { resolveContentPadding } from './utils';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

type ExpoSurfaceProps = ViewProps & {
  expoName: string;
  expoProps: Record<string, unknown>;
  expoViewId: string;
};

let slotCounter = 0;

function getExpoSurface(): ComponentType<ExpoSurfaceProps> {
  const g = globalThis as { __expoSurfaceComp?: ComponentType<ExpoSurfaceProps> };
  if (!g.__expoSurfaceComp) {
    g.__expoSurfaceComp = requireNativeComponent<ExpoSurfaceProps>('ExpoSurface');
  }
  return g.__expoSurfaceComp;
}

function toArgbHex(color?: ColorValue): string | undefined {
  if (color == null) return undefined;
  const processed = processColor(color);
  return typeof processed === 'number'
    ? '#' + (processed >>> 0).toString(16).padStart(8, '0')
    : undefined;
}

function resolveFraction(point: SnapPoint, height: number): number {
  if (point === 'half') return 0.5;
  if (point === 'full') return 1;
  const raw = 'fraction' in point ? point.fraction : height > 0 ? point.height / height : 0;
  return Math.max(0, Math.min(1, raw));
}

export function BottomSheet({
  children,
  isPresented,
  onDismiss,
  showDragIndicator = true,
  snapPoints,
  testID,
  contentPadding,
  containerColor,
  shouldDismissOnBackPress = true,
  shouldDismissOnClickOutside = true,
  scrimColor,
}: BottomSheetProps) {
  const { width, height } = useWindowDimensions();
  const dark = useColorScheme() === 'dark';
  const slotIdRef = useRef('');
  if (!slotIdRef.current) slotIdRef.current = 'expo_ui_sheet_' + ++slotCounter;
  const isPresentedRef = useRef(isPresented);
  isPresentedRef.current = isPresented;
  const [mounted, setMounted] = useState(isPresented);
  useEffect(() => {
    if (isPresented) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), 350);
    return () => clearTimeout(timer);
  }, [isPresented]);
  const detents = [
    ...new Set(
      (snapPoints ?? [])
        .map((p) => resolveFraction(p, height))
        .filter((f) => Number.isFinite(f) && f > 0)
    ),
  ].slice(0, 3);
  const fitToContents = detents.length === 0;
  const maxHeight = detents.length ? Math.round(Math.max(...detents) * height) : undefined;
  const pad = resolveContentPadding(contentPadding, { top: 16, left: 16, bottom: 24, right: 16 });
  if (!mounted && !isPresented) return null;
  const Surface = getExpoSurface();
  return (
    <>
      <Surface
        nativeID={slotIdRef.current}
        expoName="ExpoUI_Control"
        expoViewId=""
        expoProps={{ kind: 'slot' }}
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height: maxHeight,
        }}>
        <View
          testID={testID}
          style={{
            paddingLeft: pad.left,
            paddingTop: pad.top,
            paddingBottom: pad.bottom,
            paddingRight: pad.right,
          }}>
          {children}
        </View>
      </Surface>
      <Control
        kind="sheet"
        slotId={slotIdRef.current}
        value={isPresented ? 1 : 0}
        detents={detents}
        fitToContents={fitToContents}
        showDragBar={showDragIndicator}
        dismissOnBack={shouldDismissOnBackPress}
        dismissOnOutside={shouldDismissOnClickOutside}
        dismissOnSwipe={true}
        cornerRadius={24}
        tint={toArgbHex(containerColor)}
        trackTint={toArgbHex(scrimColor)}
        appearance={dark ? 'dark' : 'light'}
        style={{ width: 0, height: 0 }}
        onDismiss={() => {
          if (isPresentedRef.current) {
            onDismiss();
          }
        }}
      />
    </>
  );
}
export * from './types';
