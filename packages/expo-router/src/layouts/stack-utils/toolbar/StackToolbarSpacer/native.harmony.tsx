'use client';
import * as React from 'react';
import { View } from 'react-native';

import type { NativeToolbarSpacerProps } from './types';

export const NativeToolbarSpacer: React.FC<NativeToolbarSpacerProps> = ({ width, hidden }) => {
  if (hidden || !width) {
    return null;
  }
  return <View style={{ width }} />;
};
