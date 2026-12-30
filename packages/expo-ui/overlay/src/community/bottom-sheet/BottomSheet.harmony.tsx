import { requireNativeView } from 'expo';
import { useEffect, useImperativeHandle, useRef, useState, type ComponentType } from 'react';
import {
  processColor,
  requireNativeComponent,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  View,
  type ColorValue,
  type ViewProps,
} from 'react-native';

import { BottomSheetContext, BottomSheetInternalContext } from './context';
import { SheetScrollContextReset } from './scrollContextReset';
import { parseSnapPoint, type BottomSheetMethods, type BottomSheetProps } from './types';

export { useBottomSheet } from './context';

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

export function BottomSheet({
  ref,
  snapPoints,
  index = 0,
  onChange,
  onClose,
  onDismiss,
  enablePanDownToClose = false,
  enableDynamicSizing = true,
  handleComponent: Handle,
  backgroundStyle,
  footerComponent: Footer,
  style,
  children,
}: BottomSheetProps) {
  const { width, height } = useWindowDimensions();
  const dark = useColorScheme() === 'dark';
  const slotIdRef = useRef('');
  if (!slotIdRef.current) slotIdRef.current = 'expo_ui_cbs_' + ++slotCounter;

  const toFraction = (point: number | string) => {
    const parsed = parseSnapPoint(point);
    const frac = parsed.type === 'fraction' ? parsed.value : height > 0 ? parsed.value / height : 0.5;
    return Number.isFinite(frac) ? Math.min(1, Math.max(0.05, frac)) : 0.5;
  };
  const dynamic = enableDynamicSizing && !snapPoints?.length;
  const allFractions = snapPoints?.length ? snapPoints.map(toFraction) : [];
  // HarmonyOS bindSheet supports up to 3 detents; when >3 snapPoints are passed, keep [first, middle, last].
  const detents =
    allFractions.length > 3
      ? [
          allFractions[0]!,
          allFractions[Math.floor(allFractions.length / 2)]!,
          allFractions[allFractions.length - 1]!,
        ]
      : allFractions;
  const stopCount = detents.length || 1;
  const clamp = (n: number) => Math.max(-1, Math.min(stopCount - 1, Math.trunc(n)));

  const [selected, setSelected] = useState(() => clamp(index));
  const [openGen, setOpenGen] = useState(0);
  const [mounted, setMounted] = useState(() => clamp(index) >= 0);
  const active = useRef(selected);
  const previousIndex = useRef(index);
  const open = selected >= 0;

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), 350);
    return () => clearTimeout(timer);
  }, [open]);

  const nearest = (frac: number) => {
    if (!detents.length) return 0;
    return detents.reduce(
      (best, stop, i) => (Math.abs(frac - stop) < Math.abs(frac - detents[best]!) ? i : best),
      0
    );
  };

  function select(n: number, fromNative = false) {
    if (!Number.isFinite(n)) return;
    const next = clamp(n);
    if (!fromNative && next >= 0) setOpenGen((gen) => gen + 1);
    if (active.current === next) return;
    active.current = next;
    setSelected(next);
    onChange?.(next);
    if (next === -1) {
      onClose?.();
      onDismiss?.();
    }
  }

  useEffect(() => {
    if (index !== previousIndex.current) {
      previousIndex.current = index;
      select(index);
    } else if (active.current >= stopCount) {
      select(stopCount - 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, stopCount]);

  const close = () => select(-1);
  const methods: BottomSheetMethods = {
    snapToIndex: (n) => select(n),
    snapToPosition: (point) => select(nearest(toFraction(point))),
    expand: () => select(stopCount - 1),
    collapse: () => select(0),
    present: () => select(Math.max(index, 0)),
    close,
    forceClose: close,
    dismiss: close,
  };
  const methodsRef = useRef<BottomSheetMethods | null>(null);
  methodsRef.current = methods;
  useImperativeHandle(
    ref,
    () => ({
      snapToIndex: (n) => methodsRef.current?.snapToIndex(n),
      snapToPosition: (point) => methodsRef.current?.snapToPosition(point),
      expand: () => methodsRef.current?.expand(),
      collapse: () => methodsRef.current?.collapse(),
      present: () => methodsRef.current?.present(),
      close: () => methodsRef.current?.close(),
      forceClose: () => methodsRef.current?.forceClose(),
      dismiss: () => methodsRef.current?.dismiss(),
    }),
    []
  );

  if (!mounted && !open) return null;

  const flatBg = StyleSheet.flatten(backgroundStyle);
  const containerBg = toArgbHex(flatBg?.backgroundColor);
  const activeFrac =
    detents.length > 0 && selected >= 0
      ? (detents[Math.min(selected, detents.length - 1)] ?? detents[0]!)
      : detents.length > 0
        ? Math.max(...detents)
        : undefined;
  const sheetHeight =
    activeFrac != null
      ? Math.max(80, Math.round(activeFrac * height) - (Handle !== null ? 24 : 0))
      : undefined;
  const Surface = getExpoSurface();
  return (
    <BottomSheetInternalContext.Provider value={{ fitToContents: dynamic }}>
      <BottomSheetContext.Provider value={methods}>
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
            height: sheetHeight,
          }}>
          <SheetScrollContextReset>
            <View style={[!dynamic && { flex: 1 }, style]}>
              {children}
              {Footer && <Footer animatedFooterPosition={{ value: 0 }} />}
            </View>
          </SheetScrollContextReset>
        </Surface>
        <Control
          kind="sheet"
          slotId={slotIdRef.current}
          value={open ? 1 : 0}
          step={Math.max(0, selected)}
          openGeneration={openGen}
          detents={detents}
          fitToContents={dynamic}
          showDragBar={Handle !== null}
          dismissOnBack={enablePanDownToClose}
          dismissOnOutside={enablePanDownToClose}
          dismissOnSwipe={enablePanDownToClose}
          cornerRadius={20}
          tint={containerBg}
          appearance={dark ? 'dark' : 'light'}
          style={{ width: 0, height: 0 }}
          onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
            if (!Number.isInteger(nativeEvent) || nativeEvent < 0) return;
            if (active.current < 0) return;
            select(nativeEvent, true);
          }}
          onDismiss={() => {
            select(-1, true);
          }}
        />
      </BottomSheetContext.Provider>
    </BottomSheetInternalContext.Provider>
  );
}
