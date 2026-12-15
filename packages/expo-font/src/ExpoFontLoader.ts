import { requireNativeModule } from 'expo-modules-core';

import type { ServerFontResourceDescriptor, UnloadFontOptions } from './Font.types';

export type ExpoFontLoaderModule = {
  getLoadedFonts: () => string[];
  loadAsync: (fontFamilyName: string, localUriOrWebAsset: any) => Promise<void>;
  // Test helpers available on web and HarmonyOS.
  unloadAllAsync?: () => Promise<void>;
  unloadAsync?: (fontFamilyName: string, options?: UnloadFontOptions) => Promise<void>;
  // The following methods are only available on web.
  isLoaded?: (fontFamilyName: string, options?: UnloadFontOptions) => boolean;
  getServerResources?: () => string[];
  getServerResourceDescriptors?: () => ServerFontResourceDescriptor[];
};

const m: ExpoFontLoaderModule =
  typeof window === 'undefined'
    ? // React server mock
      {
        getLoadedFonts() {
          return [];
        },
        loadAsync() {
          return Promise.resolve();
        },
      }
    : requireNativeModule('ExpoFontLoader');
export default m;
