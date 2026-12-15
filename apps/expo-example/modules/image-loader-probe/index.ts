import { requireOptionalNativeModule } from 'expo-modules-core';

type ImageLoaderProbe = {
  runCase(id: string): Promise<string>;
};

export const imageLoaderProbe = requireOptionalNativeModule<ImageLoaderProbe>('ExpoExampleImageLoaderProbe');
