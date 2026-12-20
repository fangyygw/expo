import {
  requireNativeViewManager,
  requireOptionalNativeModule,
  UnavailabilityError,
} from 'expo-modules-core';
import { type Ref, useImperativeHandle, useRef, useState } from 'react';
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

const NativeView = requireNativeViewManager<
  Omit<LivePhotoViewProps, 'onLoadError'> & {
    action: string;
    command: number;
    onLoadError: (event: { nativeEvent: LivePhotoLoadError }) => void;
  }
>('ExpoLivePhoto');

function isAvailable(): boolean {
  const nativeModule = requireOptionalNativeModule<NativeLivePhotoModule>('ExpoLivePhoto');
  return Boolean(nativeModule?.isAvailable?.());
}

function LivePhotoView({ ref, ...props }: LivePhotoViewProps & { ref?: Ref<LivePhotoViewType> }) {
  const [{ action, command }, send] = useState({ action: '', command: 0 });
  const longPressActive = useRef(false);
  const run = (nextAction: string) =>
    send((old) => ({ action: nextAction, command: old.command + 1 }));

  useImperativeHandle(ref, () => ({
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
  }));

  if (!isAvailable()) {
    console.warn('expo-live-photo is not available on harmony');
    return null;
  }

  const { style, useDefaultGestureRecognizer = true, onLoadError, ...rest } = props;
  return (
    <Pressable
      style={style}
      disabled={!useDefaultGestureRecognizer}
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
