import { requireNativeModule } from 'expo-modules-core';
import { DeviceType } from './Device.types';
const native = requireNativeModule('ExpoDevice');
export default {
    get isDevice() {
        return native.isDevice ?? true;
    },
    get brand() {
        return native.brand || null;
    },
    get manufacturer() {
        return native.manufacturer || null;
    },
    get modelId() {
        return native.modelId || null;
    },
    get modelName() {
        return native.modelName || null;
    },
    get designName() {
        return native.designName || null;
    },
    get productName() {
        return native.productName || null;
    },
    get deviceType() {
        return native.deviceType ?? DeviceType.UNKNOWN;
    },
    get deviceYearClass() {
        return native.deviceYearClass ?? null;
    },
    get totalMemory() {
        return native.totalMemory ?? null;
    },
    get supportedCpuArchitectures() {
        return native.supportedCpuArchitectures && native.supportedCpuArchitectures.length > 0
            ? native.supportedCpuArchitectures
            : null;
    },
    get osName() {
        return native.osName || null;
    },
    get osVersion() {
        return native.osVersion || null;
    },
    get osBuildId() {
        return native.osBuildId || null;
    },
    get osInternalBuildId() {
        return native.osInternalBuildId || null;
    },
    get osBuildFingerprint() {
        return native.osBuildFingerprint || null;
    },
    get platformApiLevel() {
        return native.platformApiLevel ?? null;
    },
    get deviceName() {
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
//# sourceMappingURL=ExpoDevice.harmony.js.map