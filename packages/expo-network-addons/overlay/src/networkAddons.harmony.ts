import { requireNativeModule } from 'expo-modules-core';

export type EncodingInfo = {
  status: number;
  encoding: string;
  size: number;
};

export function inspectEncodingAsync(url: string): Promise<EncodingInfo> {
  return requireNativeModule('ExpoNetworkAddons').inspectEncodingAsync(url);
}

export default { inspectEncodingAsync };
