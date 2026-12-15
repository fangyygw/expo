import { requireNativeViewManager, requireNativeModule } from 'expo-modules-core';
import { type Ref, useImperativeHandle, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { LivePhotoViewProps, LivePhotoViewType, LivePhotoLoadError } from './LivePhoto.types';

const NativeView = requireNativeViewManager<
  Omit<LivePhotoViewProps, 'onLoadError'> & {
    action: string;
    command: number;
    onLoadError: (event: { nativeEvent: LivePhotoLoadError }) => void;
  }
>('ExpoLivePhoto');

function LivePhotoView({ ref, ...props }: LivePhotoViewProps & { ref?: Ref<LivePhotoViewType> }) {
  const [{ action, command }, send] = useState({ action: '', command: 0 });
  const run = (action: string) => send((old) => ({ action, command: old.command + 1 }));
  useImperativeHandle(ref, () => ({
    startPlayback: (style) => run(style ?? 'full'),
    stopPlayback: () => run('stop'),
  }));
  const { style, useDefaultGestureRecognizer = true, onLoadError, ...rest } = props;
  return (
    <Pressable
      style={style}
      disabled={!useDefaultGestureRecognizer}
      onLongPress={() => run('full')}
      onPressOut={() => run('stop')}>
      <NativeView
        {...rest}
        action={action}
        command={command}
        style={StyleSheet.absoluteFill}
        onLoadError={(event) => onLoadError?.(event.nativeEvent)}
      />
    </Pressable>
  );
}
export default Object.assign(LivePhotoView, {
  isAvailable: () => requireNativeModule('ExpoLivePhoto').isAvailable(),
});
