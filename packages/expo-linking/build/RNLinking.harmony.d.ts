import type { URLListener } from './Linking.types';
declare const _default: {
    addEventListener(type: "url", listener: URLListener): {
        remove(): void;
    };
    getInitialURL(): Promise<string | null>;
    openURL(url: string): Promise<true>;
    canOpenURL(url: string): Promise<boolean>;
    openSettings: () => Promise<void>;
};
export default _default;
//# sourceMappingURL=RNLinking.harmony.d.ts.map