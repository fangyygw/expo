import {
  requireNativeViewManager,
  requireOptionalNativeModule,
  UnavailabilityError,
} from 'expo-modules-core';
import { type ComponentType, type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type {
  LivePhotoLoadError,
  LivePhotoViewProps,
  LivePhotoViewStatics,
  LivePhotoViewType,
  PlaybackStyle,
} from './LivePhoto.types';

type NativeLivePhotoModule = {
  isAvailable?: () => boolean;
};

type NativeLivePhotoProps = Omit<LivePhotoViewProps, 'onLoadError'> & {
  action: string;
  command: number;
  onLoadError: (event: { nativeEvent: LivePhotoLoadError }) => void;
};

let cachedNativeView: ComponentType<NativeLivePhotoProps> | null = null;

function getNativeView(): ComponentType<NativeLivePhotoProps> | null {
  if (!isAvailable()) {
    return null;
  }
  if (!cachedNativeView) {
    cachedNativeView = requireNativeViewManager<NativeLivePhotoProps>('ExpoLivePhoto');
  }
  return cachedNativeView;
}

function isAvailable(): boolean {
  const nativeModule = requireOptionalNativeModule<NativeLivePhotoModule>('ExpoLivePhoto');
  return Boolean(nativeModule?.isAvailable?.());
}

function LivePhotoView({ ref, ...props }: LivePhotoViewProps & { ref?: Ref<LivePhotoViewType> }) {
  const [{ action, command }, send] = useState({ action: '', command: 0 });
  const longPressActive = useRef(false);
  const run = (nextAction: string) =>
    send((old) => ({ action: nextAction, command: old.command + 1 }));

  const {
    style,
    pointerEvents,
    testID,
    accessible,
    accessibilityLabel,
    accessibilityHint,
    accessibilityRole,
    accessibilityState,
    onLayout,
    useDefaultGestureRecognizer = true,
    onLoadError,
    ...rest
  } = props;

  const gestureDisabled =
    !useDefaultGestureRecognizer || pointerEvents === 'none' || pointerEvents === 'box-none';

  useEffect(() => {
    if (gestureDisabled && longPressActive.current) {
      longPressActive.current = false;
      run('stop');
    }
  }, [gestureDisabled]);

  useImperativeHandle(
    ref,
    () => ({
      startPlayback: (playbackStyle?: PlaybackStyle) => {
        if (!isAvailable()) {
          throw new UnavailabilityError('expo-live-photo', 'startPlayback');
        }
        run(playbackStyle === 'hint' ? 'hint' : 'full');
      },
      stopPlayback: () => {
        if (!isAvailable()) {
          throw new UnavailabilityError('expo-live-photo', 'stopPlayback');
        }
        run('stop');
      },
    }),
    []
  );

  const NativeView = getNativeView();
  if (!NativeView) {
    console.warn('expo-live-photo is not available on harmony');
    return null;
  }

  return (
    <Pressable
      style={style}
      pointerEvents={pointerEvents}
      testID={testID}
      accessible={accessible}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      onLayout={onLayout}
      disabled={gestureDisabled}
      onLongPress={() => {
        longPressActive.current = true;
        run('full');
      }}
      onPressOut={() => {
        if (longPressActive.current) {
          longPressActive.current = false;
          run('stop');
        }
      }}>
      <NativeView
        {...rest}
        useDefaultGestureRecognizer={useDefaultGestureRecognizer}
        action={action}
        command={command}
        style={StyleSheet.absoluteFill}
        onLoadError={(event) => onLoadError?.(event.nativeEvent)}
      />
    </Pressable>
  );
}

const LivePhotoViewWithStatics = LivePhotoView as typeof LivePhotoView & LivePhotoViewStatics;
LivePhotoViewWithStatics.isAvailable = isAvailable;

export default LivePhotoViewWithStatics;
