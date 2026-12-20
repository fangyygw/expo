import { Animated } from 'react-native';
import { type ParamListBase, type TabNavigationState } from '../../native';
import type { MaterialTopTabDescriptorMap, MaterialTopTabNavigationHelpers } from '../types';
type Props = {
    state: TabNavigationState<ParamListBase>;
    navigation: MaterialTopTabNavigationHelpers;
    descriptors: MaterialTopTabDescriptorMap;
    jumpTo: (key: string) => void;
    position: Animated.Value;
    layout: {
        width: number;
        height: number;
    };
};
export declare function MaterialTopTabBar({ state, navigation, descriptors, jumpTo, position, layout, }: Props): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=MaterialTopTabBar.harmony.d.ts.map