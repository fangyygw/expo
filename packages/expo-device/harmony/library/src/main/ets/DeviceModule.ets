import { hidebug } from '@kit.PerformanceAnalysisKit';
import { BusinessError, deviceInfo, settings, systemDateTime } from '@kit.BasicServicesKit';
import { safetyDetect } from '@kit.DeviceSecurityKit';
import {
  AsyncFunction,
  Constant,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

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
      console.warn(
        'ExpoDevice: failed to read DEVICE_NAME from DEVICE_SHARED: ' + (error as Error).message
      );
    }
    try {
      const userConfigured = settings.getValueSync(
        context.ability,
        settings.general.DEVICE_NAME,
        '',
        settings.domainName.USER_PROPERTY
      );
      if (userConfigured.trim().length > 0) {
        return userConfigured.trim();
      }
    } catch (error) {
      console.warn(
        'ExpoDevice: failed to read DEVICE_NAME from USER_PROPERTY: ' + (error as Error).message
      );
    }
  }
  const marketName = deviceInfo.marketName.trim();
  return marketName.length > 0 ? marketName : deviceInfo.productModel.trim();
}

function getSupportedCpuArchitectures(): string[] {
  return deviceInfo.abiList
    .split(',')
    .map((abi: string): string => abi.trim())
    .filter((abi: string): boolean => abi.length > 0);
}

interface LocalSysIntegrityResult {
  basicIntegrity?: boolean;
  detail?: string[];
}

export function parseLocalSysIntegrityRooted(raw: string): boolean {
  let parsed: LocalSysIntegrityResult | null = null;
  try {
    parsed = JSON.parse(raw) as LocalSysIntegrityResult;
  } catch (error) {
    throw new ExpoError(
      'ERR_DEVICE_ROOT_CHECK',
      'Invalid Device Security local integrity JSON: ' + (error as Error).message
    );
  }
  if (!parsed || typeof parsed.basicIntegrity !== 'boolean') {
    throw new ExpoError(
      'ERR_DEVICE_ROOT_CHECK',
      'Invalid Device Security local integrity payload: missing basicIntegrity.'
    );
  }
  if (parsed.basicIntegrity) {
    return false;
  }
  const details = parsed.detail;
  if (Array.isArray(details) && details.length > 0) {
    for (let i = 0; i < details.length; i++) {
      const item = details[i];
      if (item === 'jailbreak' || item === 'unlock' || item === 'attack') {
        return true;
      }
    }
    if (details.every((item: string): boolean => item === 'emulator')) {
      return false;
    }
  }
  return true;
}

async function checkIsRootedAsync(): Promise<boolean> {
  let unavailableReason = '';
  if (!canIUse('SystemCapability.Security.SafetyDetect') || deviceInfo.sdkApiVersion < 18) {
    unavailableReason =
      'SystemCapability.Security.SafetyDetect and API 18+ are required (current API: ' +
      String(deviceInfo.sdkApiVersion) +
      ').';
  } else {
    try {
      const raw: string = await safetyDetect.checkSysIntegrityOnLocal();
      return parseLocalSysIntegrityRooted(raw);
    } catch (error) {
      if (error instanceof ExpoError) {
        throw error;
      }
      const bizError = error as BusinessError;
      const code = typeof bizError.code === 'number' ? bizError.code : -1;
      const message = bizError.message ? String(bizError.message) : String(error);
      if (code === 201 || code === 801 || code === 1010800004) {
        unavailableReason = 'code=' + String(code) + ' (' + message + ')';
      } else {
        throw new ExpoError(
          'ERR_DEVICE_ROOT_CHECK',
          'SafetyDetect local integrity check failed (code=' + String(code) + '): ' + message
        );
      }
    }
  }
  throw new ExpoError('ERR_UNAVAILABLE', 'SafetyDetect unavailable: ' + unavailableReason);
}

export class DeviceModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDevice');
      const isEmulator =
        deviceInfo.productModel.toLowerCase().includes('emulator') ||
        deviceInfo.brand.toLowerCase().includes('emulator') ||
        deviceInfo.hardwareModel.toLowerCase().includes('emulator');
      Constant('isDevice', (): boolean => !isEmulator);
      Constant('designName', (): string => deviceInfo.hardwareModel);
      Constant(
        'osBuildFingerprint',
        (): string => deviceInfo.versionId.length > 0 ? deviceInfo.versionId : deviceInfo.buildRootHash
      );
      if (canIUse('SystemCapability.HiviewDFX.HiProfiler.HiDebug')) {
        try {
          const totalBytes = Number(hidebug.getSystemMemInfo().totalMem) * 1024;
          if (totalBytes > 0 && Number.isSafeInteger(totalBytes)) {
            Constant('totalMemory', (): number => totalBytes);
          }
        } catch (error) {
          console.warn('ExpoDevice: failed to read totalMemory: ' + (error as Error).message);
        }
        AsyncFunction('getMaxMemoryAsync', async (): Promise<number> => {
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
      AsyncFunction('hasPlatformFeatureAsync', async (args: Object[]): Promise<boolean> => {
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
      Constant('brand', (): string => deviceInfo.brand);
      Constant('manufacturer', (): string => deviceInfo.manufacture);
      Constant('modelName', (): string => deviceInfo.productModel);
      Constant('productName', (): string => deviceInfo.productSeries);
      Constant('deviceName', (): string => getDeviceName(this.appContext));
      Constant('deviceType', (): number => getType());
      const abis = getSupportedCpuArchitectures();
      if (abis.length > 0) {
        Constant('supportedCpuArchitectures', (): string[] => abis);
      }
      Constant('osName', (): string => 'HarmonyOS');
      Constant('osVersion', (): string => deviceInfo.osFullName);
      Constant('osBuildId', (): string => deviceInfo.displayVersion);
      Constant('osInternalBuildId', (): string => String(deviceInfo.buildVersion));
      Constant('platformApiLevel', (): number => deviceInfo.sdkApiVersion);
      AsyncFunction('getDeviceTypeAsync', async (): Promise<number> => getType());
      AsyncFunction('isRootedExperimentalAsync', async (): Promise<boolean> => checkIsRootedAsync());
      AsyncFunction('getUptimeAsync', async (): Promise<number> => {
        try {
          return systemDateTime.getUptime(systemDateTime.TimeType.STARTUP);
        } catch (error) {
          throw new ExpoError(
            'ERR_DEVICE_UPTIME',
            'Unable to read system uptime: ' + (error as Error).message
          );
        }
      });
    });
  }
}
