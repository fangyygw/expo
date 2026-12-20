import type { ColumnProps } from './Column/types';
import type { RowProps } from './Row/types';
import type { TextProps } from './Text/types';
import type { ButtonProps } from './Button/types';
import type { SliderProps } from './Slider/types';
import type { SwitchProps } from './Switch/types';
import type { CheckboxProps } from './Checkbox/types';
import type { ScrollViewProps } from './ScrollView/types';
import type { UniversalHostProps } from './Host/types';
export declare function Host({ children, style, onLayout, onLayoutContent, layoutDirection, testID, }: UniversalHostProps): import("react/jsx-runtime").JSX.Element;
export declare function Column(props: ColumnProps): import("react/jsx-runtime").JSX.Element;
export declare function Row(props: RowProps): import("react/jsx-runtime").JSX.Element;
export declare function Text(props: TextProps): import("react/jsx-runtime").JSX.Element | null;
export declare function Button(props: ButtonProps): import("react/jsx-runtime").JSX.Element | null;
export declare function Slider({ value, min, max, step, disabled, testID, onValueChange, }: SliderProps): import("react/jsx-runtime").JSX.Element;
export declare function Switch(props: SwitchProps): import("react/jsx-runtime").JSX.Element;
export declare function Checkbox(props: CheckboxProps): import("react/jsx-runtime").JSX.Element;
export declare function ScrollView(props: ScrollViewProps): import("react/jsx-runtime").JSX.Element | null;
//# sourceMappingURL=HarmonyControls.d.ts.map