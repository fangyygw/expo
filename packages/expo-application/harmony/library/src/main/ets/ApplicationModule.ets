import { bundleManager } from '@kit.AbilityKit';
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

export class ApplicationModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoApplication');
      let info: bundleManager.BundleInfo | null = null;
      let label: string = '';
      try {
        info = bundleManager.getBundleInfoForSelfSync(
          bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION
        );
        label = this.resolveApplicationName(this.appContext, info.appInfo);
      } catch (error) {
        console.warn('ExpoApplication: failed to read bundle info: ' + (error as Error).message);
      }
      const bundleInfo: bundleManager.BundleInfo | null = info;
      const applicationLabel: string = label;
      Constant('applicationId', (): string | undefined => {
        return bundleInfo ? bundleInfo.name : undefined;
      });
      Constant('nativeApplicationVersion', (): string | undefined => {
        return bundleInfo ? bundleInfo.versionName : undefined;
      });
      Constant('nativeBuildVersion', (): string | undefined => {
        return bundleInfo ? String(bundleInfo.versionCode) : undefined;
      });
      Constant('applicationName', (): string | undefined => {
        return applicationLabel.length > 0 ? applicationLabel : undefined;
      });

      AsyncFunction('getInstallationTimeAsync', async (): Promise<number> => {
        const current = this.getBundleInfoOrThrow();
        const installTime =
          current.installTime > 0 ? current.installTime : (current.firstInstallTime ?? 0);
        if (installTime <= 0) {
          throw new ExpoError(
            'ERR_APPLICATION_INSTALLATION_TIME',
            'Unable to get installation time of this application.'
          );
        }
        return installTime;
      });

      AsyncFunction('getLastUpdateTimeAsync', async (): Promise<number> => {
        const current = this.getBundleInfoOrThrow();
        if (current.updateTime <= 0) {
          throw new ExpoError(
            'ERR_APPLICATION_UPDATE_TIME',
            'Unable to get last update time of this application.'
          );
        }
        return current.updateTime;
      });
    });
  }

  private getBundleInfoOrThrow(): bundleManager.BundleInfo {
    try {
      return bundleManager.getBundleInfoForSelfSync(
        bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION
      );
    } catch (error) {
      throw new ExpoError(
        'ERR_APPLICATION_PACKAGE_NAME_NOT_FOUND',
        'Unable to get bundle info of this application: ' + (error as Error).message
      );
    }
  }

  private resolveApplicationName(
    context: ExpoModuleContext,
    appInfo: bundleManager.ApplicationInfo
  ): string {
    if (appInfo.labelId > 0) {
      try {
        const resolved = context.ability.resourceManager.getStringSync(appInfo.labelId);
        if (resolved.length > 0) {
          return resolved;
        }
      } catch (error) {
        console.warn('ExpoApplication: failed to resolve labelId: ' + (error as Error).message);
      }
    }
    try {
      const resolvedByResource = context.ability.resourceManager.getStringSync(appInfo.labelResource);
      if (resolvedByResource.length > 0) {
        return resolvedByResource;
      }
    } catch (resourceError) {
      console.warn(
        'ExpoApplication: failed to resolve labelResource: ' + (resourceError as Error).message
      );
    }
    if (appInfo.label.length > 0 && !appInfo.label.startsWith('$string:')) {
      return appInfo.label;
    }
    return '';
  }
}
