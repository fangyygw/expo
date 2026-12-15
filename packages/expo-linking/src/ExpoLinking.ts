import { requireNativeModule, NativeModule } from 'expo-modules-core';

import type { URLListener } from './Linking.types';

type ExpoLinkingModuleEvents = {
  onURLReceived: URLListener;
};

declare class ExpoLinkingNativeModule extends NativeModule<ExpoLinkingModuleEvents> {
  getLinkingURL(): string | null;
  clearInitialURL(): void;
}

const ExpoLinking = requireNativeModule<ExpoLinkingNativeModule>('ExpoLinking');
export default ExpoLinking;
