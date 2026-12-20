"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MaskedView = MaskedView;
const jsx_runtime_1 = require("react/jsx-runtime");
let HarmonyMaskedView;
try {
    const community = require('@expo/ui/community/masked-view');
    HarmonyMaskedView = community.MaskedView ?? community.default;
}
catch {
    try {
        HarmonyMaskedView = require('@react-native-masked-view/masked-view').default;
    }
    catch {
        // Optional dependency not installed.
    }
}
function MaskedView({ children, ...rest }) {
    if (HarmonyMaskedView) {
        return (0, jsx_runtime_1.jsx)(HarmonyMaskedView, { ...rest, children: children });
    }
    return children;
}
//# sourceMappingURL=MaskedView.harmony.js.map