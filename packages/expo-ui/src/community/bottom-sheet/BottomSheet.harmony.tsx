import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useColorScheme,
  useWindowDimensions,
  type GestureResponderEvent,
  type ViewProps,
} from 'react-native';

import { BottomSheetContext, BottomSheetInternalContext } from './context';
import { parseSnapPoint, type BottomSheetMethods, type BottomSheetProps } from './types';

export { useBottomSheet } from './context';

export function BottomSheet({
  ref,
  snapPoints,
  index = 0,
  onChange,
  onClose,
  onDismiss,
  enablePanDownToClose = false,
  enableHandlePanningGesture = true,
  enableContentPanningGesture = true,
  enableDynamicSizing = true,
  animateOnMount = true,
  enableOverDrag = true,
  overDragResistanceFactor = 2.5,
  handleComponent: Handle,
  backdropComponent: Backdrop,
  backgroundComponent: Background,
  footerComponent: Footer,
  style,
  backgroundStyle,
  containerStyle,
  handleStyle,
  handleIndicatorStyle,
  keyboardBehavior,
  children,
}: BottomSheetProps) {
  const { height } = useWindowDimensions();
  const dark = useColorScheme() === 'dark';
  const toPixels = (point: number | string) => {
    const parsed = parseSnapPoint(point);
    const pixels = parsed.type === 'fraction' ? parsed.value * height : parsed.value;
    return Number.isFinite(pixels) ? Math.min(height, Math.max(1, pixels)) : height;
  };
  const dynamic = enableDynamicSizing && !snapPoints?.length;
  const [measured, setMeasured] = useState(0);
  const stops = snapPoints?.length
    ? snapPoints.map(toPixels)
    : [dynamic && measured ? measured : height / 2];
  const clamp = (n: number) => Math.max(-1, Math.min(stops.length - 1, Math.trunc(n)));
  const [selected, setSelected] = useState(() => clamp(index));
  const [override, setOverride] = useState<number>();
  const [drag, setDrag] = useState<number>();
  const active = useRef(selected);
  const previousIndex = useRef(index);
  const anchor = useRef({ y: 0, height: 0 });
  const open = selected >= 0;
  const current = drag ?? override ?? stops[clamp(selected)] ?? 0;
  const nearest = (pixels: number) =>
    stops.reduce(
      (best, stop, i) => (Math.abs(pixels - stop) < Math.abs(pixels - stops[best]!) ? i : best),
      0
    );
  function select(n: number, pixels?: number) {
    if (!Number.isFinite(n)) return;
    const next = clamp(n);
    setOverride(pixels);
    setDrag(undefined);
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
    } else if (active.current >= stops.length) select(stops.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, stops.length]);
  const close = () => select(-1);
  const methods: BottomSheetMethods = {
    snapToIndex: select,
    snapToPosition: (point) => {
      const h = toPixels(point);
      select(nearest(h), h);
    },
    expand: () => select(stops.length - 1),
    collapse: () => select(0),
    present: () => select(Math.max(index, 0)),
    close,
    forceClose: close,
    dismiss: close,
  };
  useImperativeHandle(ref, () => methods);
  if (!open) return null;
  const props = {
    animatedIndex: { value: selected },
    animatedPosition: { value: height - current },
  };
  const delta = (e: GestureResponderEvent) =>
    anchor.current.height + anchor.current.y - e.nativeEvent.pageY;
  const gestures: ViewProps = {
    onStartShouldSetResponder: () => true,
    onResponderGrant: (e) => {
      anchor.current = { y: e.nativeEvent.pageY, height: current };
    },
    onResponderMove: (e) => {
      const y = delta(e),
        min = enablePanDownToClose ? 1 : stops[0]!,
        max = stops[stops.length - 1]!;
      const bound = Math.max(min, Math.min(max, y));
      const extra = enableOverDrag ? (y - bound) / Math.max(1, overDragResistanceFactor) : 0;
      setDrag(Math.max(1, Math.min(height, bound + extra)));
    },
    onResponderRelease: (e) => {
      const y = delta(e);
      if (enablePanDownToClose && y < stops[0]! - Math.min(96, stops[0]! * 0.35)) close();
      else select(nearest(y));
    },
    onResponderTerminate: () => setDrag(undefined),
  };
  const fit = dynamic && drag == null && override == null;
  return (
    <BottomSheetInternalContext.Provider value={{ fitToContents: fit }}>
      <BottomSheetContext.Provider value={methods}>
        <Modal
          transparent
          visible
          animationType={animateOnMount ? 'slide' : 'none'}
          onRequestClose={close}>
          <KeyboardAvoidingView
            behavior={keyboardBehavior === 'fillParent' ? 'height' : 'padding'}
            style={[{ flex: 1, justifyContent: 'flex-end' }, containerStyle]}>
            {Backdrop ? (
              <Backdrop {...props} style={StyleSheet.absoluteFill} />
            ) : (
              <Pressable
                style={[StyleSheet.absoluteFill, { backgroundColor: '#0006' }]}
                accessibilityLabel="Dismiss"
                onPress={close}
              />
            )}
            <View
              style={[
                {
                  maxHeight: '100%',
                  overflow: 'hidden',
                  borderTopLeftRadius: 20,
                  borderTopRightRadius: 20,
                },
                !fit && { height: current },
                style,
              ]}
              onLayout={(e) => {
                if (fit) setMeasured(e.nativeEvent.layout.height);
              }}>
              {Background ? (
                <Background
                  {...props}
                  style={[StyleSheet.absoluteFill, backgroundStyle]}
                  pointerEvents="none"
                />
              ) : (
                Background !== null && (
                  <View
                    pointerEvents="none"
                    style={[
                      StyleSheet.absoluteFill,
                      { backgroundColor: dark ? '#222' : 'white' },
                      backgroundStyle,
                    ]}
                  />
                )
              )}
              {Handle !== null && (
                <View
                  {...(enableHandlePanningGesture ? gestures : {})}
                  style={[
                    { minHeight: 34, alignItems: 'center', justifyContent: 'center' },
                    handleStyle,
                  ]}
                  accessibilityRole="adjustable"
                  accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                  onAccessibilityAction={(e) =>
                    select(
                      Math.max(0, selected + (e.nativeEvent.actionName === 'increment' ? 1 : -1))
                    )
                  }>
                  {Handle ? (
                    <Handle {...props} />
                  ) : (
                    <View
                      style={[
                        { width: 38, height: 5, borderRadius: 3, backgroundColor: '#888' },
                        handleIndicatorStyle,
                      ]}
                    />
                  )}
                </View>
              )}
              <View
                style={!fit && { flex: 1 }}
                {...(enableContentPanningGesture
                  ? {
                      ...gestures,
                      onStartShouldSetResponder: () => false,
                      onTouchStart: (e) => {
                        anchor.current = { y: e.nativeEvent.pageY, height: current };
                      },
                      onMoveShouldSetResponder: (e) =>
                        Math.abs(e.nativeEvent.pageY - anchor.current.y) > 8,
                    }
                  : {})}>
                {children}
              </View>
              {Footer && <Footer animatedFooterPosition={{ value: 0 }} />}
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </BottomSheetContext.Provider>
    </BottomSheetInternalContext.Provider>
  );
}
