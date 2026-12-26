import { requireNativeComponent, StyleSheet, type ViewProps } from 'react-native';

import type { MaskedViewProps } from './types';

const MaskGroup = requireNativeComponent<ViewProps>('ExpoMaskGroup');
const MaskLayer = requireNativeComponent<ViewProps>('ExpoMaskLayer');

export function MaskedView({ maskElement, children, ...props }: MaskedViewProps) {
  return (
    <MaskGroup {...props} collapsable={false}>
      {children}
      <MaskLayer
        collapsable={false}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        {maskElement}
      </MaskLayer>
    </MaskGroup>
  );
}

export default MaskedView;
