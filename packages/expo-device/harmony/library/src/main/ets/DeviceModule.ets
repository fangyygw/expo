import { hidebug } from '@kit.PerformanceAnalysisKit';
import { deviceInfo, systemDateTime } from '@kit.BasicServicesKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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

export class DeviceModule extends ExpoModule {
  public name: string = 'ExpoDevice';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['isDevice'] = !deviceInfo.productModel.toLowerCase().includes('emulator');
    this.constants['designName'] = deviceInfo.hardwareModel;
    this.constants['osBuildFingerprint'] = deviceInfo.buildRootHash;
    if (canIUse('SystemCapability.HiviewDFX.HiProfiler.HiDebug')) {
      this.constants['totalMemory'] = Number(hidebug.getSystemMemInfo().totalMem) * 1024;
      this.methods.set('getMaxMemoryAsync', async (): Promise<number> => {
        const limit = Number(hidebug.getAppMemoryLimit().rssLimit);
        // A platform with no RSS limit can return an unsigned sentinel.
        const bytes = limit * 1024;
        return bytes > 0 && Number.isSafeInteger(bytes) ? bytes : -1;
      });
    }
    this.methods.set('hasPlatformFeatureAsync', async (args: Object[]): Promise<boolean> => {
      const capability = args[0] as string;
      return capability.startsWith('SystemCapability.') && canIUse(capability);
    });
    this.constants['brand'] = deviceInfo.brand;
    this.constants['manufacturer'] = deviceInfo.manufacture;
    this.constants['modelName'] = deviceInfo.productModel;
    this.constants['productName'] = deviceInfo.productSeries;
    this.constants['deviceName'] = deviceInfo.marketName;
    this.constants['deviceType'] = getType();
    this.constants['supportedCpuArchitectures'] = deviceInfo.abiList.split(',');
    this.constants['osName'] = 'HarmonyOS';
    this.constants['osVersion'] = deviceInfo.osFullName;
    this.constants['osBuildId'] = deviceInfo.displayVersion;
    this.constants['osInternalBuildId'] = String(deviceInfo.buildVersion);
    this.constants['platformApiLevel'] = deviceInfo.sdkApiVersion;
    this.methods.set('getDeviceTypeAsync', async (): Promise<number> => getType());
    this.methods.set('getUptimeAsync', async (): Promise<number> => {
      return systemDateTime.getUptime(systemDateTime.TimeType.STARTUP);
    });
  }
}
