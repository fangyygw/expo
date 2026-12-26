'use client';
import { type ReactNode, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  ToolbarColorContext,
  ToolbarPlacementContext,
  type ToolbarColors,
  type ToolbarPlacement,
} from './context';
import type {
  NativeStackHeaderItemProps,
  NativeStackNavigationOptions,
} from '../../../react-navigation/native-stack';

export function processHeaderItemsForPlatform(
  children: ReactNode,
  placement: ToolbarPlacement,
  colors?: ToolbarColors
): NativeStackNavigationOptions | null {
  if (placement !== 'left' && placement !== 'right') {
    return null;
  }

  const headerContent = (props: NativeStackHeaderItemProps) => (
    <HarmonyHeaderToolbarHost placement={placement} colors={colors} headerProps={props}>
      {children}
    </HarmonyHeaderToolbarHost>
  );

  if (placement === 'left') {
    return {
      headerShown: true,
      headerLeft: headerContent,
    };
  }

  return {
    headerShown: true,
    headerRight: headerContent,
  };
}

function HarmonyHeaderToolbarHost({
  children,
  placement,
  colors,
  headerProps,
}: {
  children: ReactNode;
  placement: ToolbarPlacement;
  colors?: ToolbarColors;
  headerProps?: NativeStackHeaderItemProps;
}) {
  const effectiveColors = useMemo(
    () => ({
      ...colors,
      tintColor: colors?.tintColor ?? headerProps?.tintColor,
    }),
    [colors, headerProps?.tintColor]
  );

  return (
    <ToolbarPlacementContext.Provider value={placement}>
      <ToolbarColorContext.Provider value={effectiveColors}>
        <View style={styles.row}>{children}</View>
      </ToolbarColorContext.Provider>
    </ToolbarPlacementContext.Provider>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
