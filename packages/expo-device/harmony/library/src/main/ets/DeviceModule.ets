import { hidebug } from '@kit.PerformanceAnalysisKit';
import { deviceInfo, settings, systemDateTime } from '@kit.BasicServicesKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

function getType(): number {
  switch (deviceInfo.deviceType) {
    case 'default':
    case 'phone':
      return 1;
    case 'tablet':
      return 2;
    case '2in1':
    case 'pc':
      return 3;
    case 'tv':
      return 4;
    default:
      return 0;
  }
}

function getDeviceName(context: ExpoModuleContext): string {
  if (canIUse('SystemCapability.Applications.Settings.Core')) {
    try {
      const configured = settings.getValueSync(context.ability, settings.general.DEVICE_NAME, '');
      if (configured.trim().length > 0) {
        return configured.trim();
      }
    } catch (error) {
      console.warn('ExpoDevice: failed to read DEVICE_NAME from settings: ' + (error as Error).message);
    }
  }
  return deviceInfo.marketName;
}

function getSupportedCpuArchitectures(): string[] {
  return deviceInfo.abiList
    .split(',')
    .map((abi: string): string => abi.trim())
    .filter((abi: string): boolean => abi.length > 0);
}

export class DeviceModule extends ExpoModule {
  public name: string = 'ExpoDevice';

  constructor(context: ExpoModuleContext) {
    super(context);
    const isEmulator =
      deviceInfo.productModel.toLowerCase().includes('emulator') ||
      deviceInfo.brand.toLowerCase().includes('emulator');
    this.constants['isDevice'] = !isEmulator;
    this.constants['designName'] = deviceInfo.hardwareModel;
    this.constants['osBuildFingerprint'] =
      deviceInfo.versionId.length > 0 ? deviceInfo.versionId : deviceInfo.buildRootHash;
    if (canIUse('SystemCapability.HiviewDFX.HiProfiler.HiDebug')) {
      try {
        const totalBytes = Number(hidebug.getSystemMemInfo().totalMem) * 1024;
        if (totalBytes > 0 && Number.isSafeInteger(totalBytes)) {
          this.constants['totalMemory'] = totalBytes;
        }
      } catch (error) {
        console.warn('ExpoDevice: failed to read totalMemory: ' + (error as Error).message);
      }
      this.methods.set('getMaxMemoryAsync', async (): Promise<number> => {
        try {
          const limit = Number(hidebug.getAppMemoryLimit().rssLimit);
          // A platform with no RSS limit can return 0 or an unsigned sentinel (UINT64_MAX).
          const bytes = limit * 1024;
          return bytes > 0 && Number.isSafeInteger(bytes) ? bytes : -1;
        } catch (error) {
          throw new ExpoError(
            'ERR_DEVICE_MAX_MEMORY',
            'Unable to read app memory limit: ' + (error as Error).message
          );
        }
      });
    }
    this.methods.set('hasPlatformFeatureAsync', async (args: Object[]): Promise<boolean> => {
      if (args.length === 0 || typeof args[0] !== 'string') {
        return false;
      }
      const capability = args[0] as string;
      if (!capability.startsWith('SystemCapability.')) {
        return false;
      }
      try {
        return canIUse(capability);
      } catch (_error) {
        return false;
      }
    });
    this.constants['brand'] = deviceInfo.brand;
    this.constants['manufacturer'] = deviceInfo.manufacture;
    this.constants['modelName'] = deviceInfo.productModel;
    this.constants['productName'] = deviceInfo.productSeries;
    this.constants['deviceName'] = getDeviceName(context);
    this.constants['deviceType'] = getType();
    const abis = getSupportedCpuArchitectures();
    if (abis.length > 0) {
      this.constants['supportedCpuArchitectures'] = abis;
    }
    this.constants['osName'] = 'HarmonyOS';
    this.constants['osVersion'] = deviceInfo.osFullName;
    this.constants['osBuildId'] = deviceInfo.displayVersion;
    this.constants['osInternalBuildId'] = String(deviceInfo.buildVersion);
    this.constants['platformApiLevel'] = deviceInfo.sdkApiVersion;
    this.methods.set('getDeviceTypeAsync', async (): Promise<number> => getType());
    this.methods.set('getUptimeAsync', async (): Promise<number> => {
      try {
        return systemDateTime.getUptime(systemDateTime.TimeType.STARTUP);
      } catch (error) {
        throw new ExpoError(
          'ERR_DEVICE_UPTIME',
          'Unable to read system uptime: ' + (error as Error).message
        );
      }
    });
  }
}
