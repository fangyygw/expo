import { jsx as _jsx } from "react/jsx-runtime";
import { requireNativeViewManager } from 'expo-modules-core';
const NativeGlassView = requireNativeViewManager('ExpoGlassEffect', 'GlassView');
export default function GlassView(props) {
    return _jsx(NativeGlassView, { ...props });
}
//# sourceMappingURL=GlassView.harmony.js.map