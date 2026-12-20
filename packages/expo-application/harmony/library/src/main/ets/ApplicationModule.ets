import { bundleManager } from '@kit.AbilityKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class ApplicationModule extends ExpoModule {
  public name: string = 'ExpoApplication';

  constructor(context: ExpoModuleContext) {
    super(context);
    let info: bundleManager.BundleInfo | null = null;
    try {
      info = bundleManager.getBundleInfoForSelfSync(
        bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION
      );
      this.constants['applicationId'] = info.name;
      this.constants['nativeApplicationVersion'] = info.versionName;
      this.constants['nativeBuildVersion'] = String(info.versionCode);
      const label = this.resolveApplicationName(context, info.appInfo);
      if (label.length > 0) {
        this.constants['applicationName'] = label;
      }
    } catch (error) {
      console.warn('ExpoApplication: failed to read bundle info: ' + (error as Error).message);
    }

    this.methods.set('getInstallationTimeAsync', async (): Promise<number> => {
      const current = info ?? this.getBundleInfoOrThrow();
      const first = current.firstInstallTime ?? 0;
      const installTime = first > 0 ? first : current.installTime;
      if (installTime <= 0) {
        throw new ExpoError(
          'ERR_APPLICATION_INSTALLATION_TIME',
          'Unable to get installation time of this application.'
        );
      }
      return installTime;
    });

    this.methods.set('getLastUpdateTimeAsync', async (): Promise<number> => {
      const current = info ?? this.getBundleInfoOrThrow();
      if (current.updateTime <= 0) {
        throw new ExpoError(
          'ERR_APPLICATION_UPDATE_TIME',
          'Unable to get last update time of this application.'
        );
      }
      return current.updateTime;
    });
  }

  private getBundleInfoOrThrow(): bundleManager.BundleInfo {
    try {
      return bundleManager.getBundleInfoForSelfSync(
        bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION
      );
    } catch (error) {
      throw new ExpoError(
        'ERR_APPLICATION_PACKAGE_INFO',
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
    if (appInfo.label.length > 0 && !appInfo.label.startsWith('$string:')) {
      return appInfo.label;
    }
    return '';
  }
}
