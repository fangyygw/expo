import { requireNativeModule } from 'expo-modules-core';

import { DeviceType } from './Device.types';

type NativeExpoDevice = {
  isDevice?: boolean;
  brand?: string;
  manufacturer?: string;
  modelId?: string;
  modelName?: string;
  designName?: string;
  productName?: string;
  deviceType?: DeviceType;
  deviceYearClass?: number;
  totalMemory?: number;
  supportedCpuArchitectures?: string[];
  osName?: string;
  osVersion?: string;
  osBuildId?: string;
  osInternalBuildId?: string;
  osBuildFingerprint?: string;
  platformApiLevel?: number;
  deviceName?: string;
  getDeviceTypeAsync?: () => Promise<DeviceType>;
  getUptimeAsync?: () => Promise<number>;
  getMaxMemoryAsync?: () => Promise<number>;
  isRootedExperimentalAsync?: () => Promise<boolean>;
  isSideLoadingEnabledAsync?: () => Promise<boolean>;
  getPlatformFeaturesAsync?: () => Promise<string[]>;
  hasPlatformFeatureAsync?: (feature: string) => Promise<boolean>;
};

const native = requireNativeModule<NativeExpoDevice>('ExpoDevice');

export default {
  get isDevice(): boolean {
    return native.isDevice ?? true;
  },
  get brand(): string | null {
    return native.brand || null;
  },
  get manufacturer(): string | null {
    return native.manufacturer || null;
  },
  get modelId(): string | null {
    return native.modelId || null;
  },
  get modelName(): string | null {
    return native.modelName || null;
  },
  get designName(): string | null {
    return native.designName || null;
  },
  get productName(): string | null {
    return native.productName || null;
  },
  get deviceType(): DeviceType | null {
    return native.deviceType ?? DeviceType.UNKNOWN;
  },
  get deviceYearClass(): number | null {
    return native.deviceYearClass ?? null;
  },
  get totalMemory(): number | null {
    return native.totalMemory ?? null;
  },
  get supportedCpuArchitectures(): string[] | null {
    return native.supportedCpuArchitectures && native.supportedCpuArchitectures.length > 0
      ? native.supportedCpuArchitectures
      : null;
  },
  get osName(): string | null {
    return native.osName || null;
  },
  get osVersion(): string | null {
    return native.osVersion || null;
  },
  get osBuildId(): string | null {
    return native.osBuildId || null;
  },
  get osInternalBuildId(): string | null {
    return native.osInternalBuildId || null;
  },
  get osBuildFingerprint(): string | null {
    return native.osBuildFingerprint || null;
  },
  get platformApiLevel(): number | null {
    return native.platformApiLevel ?? null;
  },
  get deviceName(): string | null {
    return native.deviceName || null;
  },
  getDeviceTypeAsync: native.getDeviceTypeAsync,
  getUptimeAsync: native.getUptimeAsync,
  getMaxMemoryAsync: native.getMaxMemoryAsync,
  isRootedExperimentalAsync: native.isRootedExperimentalAsync,
  isSideLoadingEnabledAsync: native.isSideLoadingEnabledAsync,
  getPlatformFeaturesAsync: native.getPlatformFeaturesAsync,
  hasPlatformFeatureAsync: native.hasPlatformFeatureAsync,
};
