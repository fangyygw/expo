import { requireNativeModule, NativeModule } from 'expo-modules-core';

import type { URLListener } from './Linking.types';

type ExpoLinkingModuleEvents = {
  onURLReceived: URLListener;
};

declare class ExpoLinkingNativeModule extends NativeModule<ExpoLinkingModuleEvents> {
  getLinkingURL(): string | null;
  clearInitialURL(): void;
  canOpenOwnURL?(url: string): boolean;
}

const ExpoLinking = requireNativeModule<ExpoLinkingNativeModule>('ExpoLinking');
export default ExpoLinking;
