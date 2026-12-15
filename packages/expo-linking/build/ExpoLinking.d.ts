import { NativeModule } from 'expo-modules-core';
import type { URLListener } from './Linking.types';
type ExpoLinkingModuleEvents = {
    onURLReceived: URLListener;
};
declare class ExpoLinkingNativeModule extends NativeModule<ExpoLinkingModuleEvents> {
    getLinkingURL(): string | null;
    clearInitialURL(): void;
}
declare const ExpoLinking: ExpoLinkingNativeModule;
export default ExpoLinking;
//# sourceMappingURL=ExpoLinking.d.ts.map