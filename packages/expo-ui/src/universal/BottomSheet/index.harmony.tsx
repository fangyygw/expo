import { Modal, Pressable, View, useWindowDimensions, useColorScheme } from 'react-native';
import type { BottomSheetProps } from './types';
import { resolveContentPadding } from './utils';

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
  const { height } = useWindowDimensions();
  const dark = useColorScheme() === 'dark';
  const point = snapPoints?.[0];
  const sheetHeight =
    point === 'half'
      ? height / 2
      : point === 'full'
        ? height
        : point
          ? 'fraction' in point
            ? point.fraction * height
            : point.height
          : undefined;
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
          {showDragIndicator && (
            <View
              style={{
                alignSelf: 'center',
                width: 36,
                height: 4,
                borderRadius: 2,
                marginBottom: 12,
                backgroundColor: '#828282',
              }}
            />
          )}
          {children}
        </View>
      </View>
    </Modal>
  );
}
export * from './types';
