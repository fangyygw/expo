import type { SplitViewColumnProps } from './elements';
import type { SplitViewProps } from './split-view';
export type { SplitViewColumnProps, SplitViewProps };
export type { SplitHostProps } from 'react-native-screens/experimental';
export declare function SplitViewColumn({ children }: SplitViewColumnProps): import("react/jsx-runtime").JSX.Element;
export declare function SplitViewInspector({ children }: SplitViewColumnProps): import("react/jsx-runtime").JSX.Element;
declare function SplitViewNavigator({ ref, children, style, columnMetrics: m, preferredDisplayMode, preferredSplitBehavior, topColumnForCollapsing, primaryEdge, displayModeButtonVisibility, showSecondaryToggleButton, showInspector, onInspectorHide, onCollapse, onExpand, onDisplayModeWillChange, primaryBackgroundStyle, colorScheme, onLayout, orientation, presentsWithGesture, ...viewProps }: SplitViewProps): import("react/jsx-runtime").JSX.Element;
export declare const SplitView: typeof SplitViewNavigator & {
    Column: typeof SplitViewColumn;
    Inspector: typeof SplitViewInspector;
};
//# sourceMappingURL=index.harmony.d.ts.map