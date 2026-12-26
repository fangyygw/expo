'use client';
import * as React from 'react';
import { View } from 'react-native';

import type { NativeToolbarViewProps } from './types';

export const NativeToolbarView: React.FC<NativeToolbarViewProps> = ({ children, hidden }) => {
  if (hidden) {
    return null;
  }
  return <View>{children}</View>;
};
