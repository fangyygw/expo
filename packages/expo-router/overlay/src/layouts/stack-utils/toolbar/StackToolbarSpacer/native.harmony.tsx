'use client';
import * as React from 'react';
import { View } from 'react-native';

import type { NativeToolbarSpacerProps } from './types';
import { useToolbarPlacement } from '../context';

export const NativeToolbarSpacer: React.FC<NativeToolbarSpacerProps> = ({ width, hidden }) => {
  const placement = useToolbarPlacement();
  if (hidden) {
    return null;
  }
  if (typeof width === 'number' && width > 0) {
    return <View style={{ width }} />;
  }
  if (placement === 'bottom') {
    return <View style={{ flex: 1, minWidth: 8 }} />;
  }
  return null;
};
