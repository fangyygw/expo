import * as React from 'react';
import type { ViewProps } from 'react-native';

type Props = ViewProps & {
  maskElement: React.ReactElement;
  children: React.ReactElement;
};

let HarmonyMaskedView: React.ComponentType<Props> | undefined;

try {
  const community = require('@expo/ui/community/masked-view');
  HarmonyMaskedView = community.MaskedView ?? community.default;
} catch {
  try {
    HarmonyMaskedView = require('@react-native-masked-view/masked-view').default;
  } catch {
    // Optional dependency not installed.
  }
}

export function MaskedView({ children, ...rest }: Props) {
  if (HarmonyMaskedView) {
    return <HarmonyMaskedView {...rest}>{children}</HarmonyMaskedView>;
  }
  return children;
}
