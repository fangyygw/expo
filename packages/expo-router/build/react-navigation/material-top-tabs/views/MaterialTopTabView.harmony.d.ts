import { type StyleProp, type ViewStyle } from 'react-native';
import { type ParamListBase, type TabNavigationState } from '../../native';
import type { MaterialTopTabDescriptorMap, MaterialTopTabNavigationConfig, MaterialTopTabNavigationHelpers } from '../types';
type Props = MaterialTopTabNavigationConfig & {
    state: TabNavigationState<ParamListBase>;
    navigation: MaterialTopTabNavigationHelpers;
    descriptors: MaterialTopTabDescriptorMap;
    style?: StyleProp<ViewStyle>;
    tabBarPosition?: 'top' | 'bottom';
    keyboardDismissMode?: 'none' | 'on-drag' | 'auto';
    initialLayout?: {
        width?: number;
        height?: number;
    };
};
export declare function MaterialTopTabView({ state, navigation, descriptors, tabBar, tabBarPosition, style, initialLayout, keyboardDismissMode, }: Props): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=MaterialTopTabView.harmony.d.ts.map