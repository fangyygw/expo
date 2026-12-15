import { useState, useRef } from 'react';
import { Modal, Pressable, View, useWindowDimensions, useColorScheme } from 'react-native';
import type { BottomSheetProps, SnapPoint } from './types';
import { resolveContentPadding } from './utils';

function resolvePoint(point: SnapPoint, height: number) {
  const pixels =
    point === 'half'
      ? height / 2
      : point === 'full'
        ? height
        : 'fraction' in point
          ? height * point.fraction
          : point.height;
  return Math.max(0, Math.min(height, pixels));
}

export function BottomSheet(props: BottomSheetProps) {
  const { height } = useWindowDimensions();
  const dark = useColorScheme() === 'dark';
  const stops = [
    ...new Set(
      (props.snapPoints ?? [])
        .map((p) => resolvePoint(p, height))
        .filter((p) => Number.isFinite(p) && p > 0)
    ),
  ];
  if (stops.length > 1)
    return (
      <DraggableSheet
        key={String(props.isPresented) + stops.join(',')}
        {...props}
        stops={stops}
        screen={height}
        dark={dark}
      />
    );
  return renderSheet(props, height, dark, stops[0]);
}

function DraggableSheet(
  props: BottomSheetProps & { stops: number[]; screen: number; dark: boolean }
) {
  const { stops, screen, dark } = props;
  const [position, setPosition] = useState(stops[0]!);
  const origin = useRef({ y: 0, height: position });
  const minimum = Math.min(...stops);
  const maximum = Math.max(...stops);
  const snap = (y: number) => {
    const projected = origin.current.height + origin.current.y - y;
    if (projected < minimum - Math.min(96, minimum * 0.35)) {
      setPosition(minimum);
      props.onDismiss();
      return;
    }
    setPosition(
      stops.reduce((a, b) => (Math.abs(projected - b) < Math.abs(projected - a) ? b : a))
    );
  };
  return renderSheet(props, screen, dark, position, {
    onStartShouldSetResponder: () => true,
    onResponderGrant: (e) => {
      origin.current = { y: e.nativeEvent.pageY, height: position };
    },
    onResponderMove: (e) =>
      setPosition(
        Math.max(
          1,
          Math.min(maximum, origin.current.height + origin.current.y - e.nativeEvent.pageY)
        )
      ),
    onResponderRelease: (e) => snap(e.nativeEvent.pageY),
    onResponderTerminate: () => setPosition(origin.current.height),
    accessibilityRole: 'adjustable',
    accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
    onAccessibilityAction: (e) => {
      const ordered = [...stops].sort((a, b) => a - b);
      const delta = e.nativeEvent.actionName === 'increment' ? 1 : -1;
      setPosition(ordered[ordered.indexOf(position) + delta] ?? position);
    },
  });
}

function renderSheet(
  {
    children,
    isPresented,
    onDismiss,
    showDragIndicator = true,
    testID,
    contentPadding,
    containerColor,
    shouldDismissOnBackPress = true,
    shouldDismissOnClickOutside = true,
    scrimColor,
  }: BottomSheetProps,
  height: number,
  dark: boolean,
  sheetHeight?: number,
  drag?: import('react-native').ViewProps
) {
  const pad = resolveContentPadding(contentPadding, { top: 16, left: 16, bottom: 24, right: 16 });
  return (
    <Modal
      visible={isPresented}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (shouldDismissOnBackPress) onDismiss();
      }}>
      <View
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: scrimColor ?? 'rgba(0,0,0,0.4)',
        }}>
        <Pressable
          accessibilityRole="button"
          disabled={!shouldDismissOnClickOutside}
          style={{ flex: 1 }}
          onPress={onDismiss}
        />
        <View
          testID={testID}
          style={{
            height: sheetHeight,
            maxHeight: height,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: containerColor ?? (dark ? '#181818' : 'white'),
            paddingLeft: pad.left,
            paddingTop: pad.top,
            paddingBottom: pad.bottom,
            paddingRight: pad.right,
          }}>
          {(showDragIndicator || drag) && (
            <View {...drag} style={{ minHeight: drag ? 32 : 16, justifyContent: 'center' }}>
              {showDragIndicator && (
                <View
                  style={{
                    alignSelf: 'center',
                    width: 36,
                    height: 4,
                    borderRadius: 2,

                    backgroundColor: '#828282',
                  }}
                />
              )}
            </View>
          )}
          {children}
        </View>
      </View>
    </Modal>
  );
}
export * from './types';
