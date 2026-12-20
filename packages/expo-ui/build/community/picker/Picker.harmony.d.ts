import { type ComponentType } from 'react';
import { type PickerItemProps, type PickerItemValue, type PickerProps } from './types';
export declare function Picker<T extends PickerItemValue>({ ref, children, enabled, selectedValue, onValueChange, testID, style, }: PickerProps<T>): import("react/jsx-runtime").JSX.Element;
export declare namespace Picker {
    var Item: ComponentType<PickerItemProps>;
}
//# sourceMappingURL=Picker.harmony.d.ts.map