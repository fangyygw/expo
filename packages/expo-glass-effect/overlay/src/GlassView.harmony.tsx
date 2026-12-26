import { requireNativeViewManager } from 'expo-modules-core';
import type { GlassViewProps } from './GlassView.types';

const NativeGlassView = requireNativeViewManager<GlassViewProps>('ExpoGlassEffect', 'GlassView');

export default function GlassView(props: GlassViewProps) {
  return <NativeGlassView {...props} />;
}
