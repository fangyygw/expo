import { bundleManager } from '@kit.AbilityKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class ApplicationModule extends ExpoModule {
  public name: string = 'ExpoApplication';

  constructor(context: ExpoModuleContext) {
    super(context);
    const info = bundleManager.getBundleInfoForSelfSync(bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION);
    this.constants['applicationId'] = info.name;
    this.constants['nativeApplicationVersion'] = info.versionName;
    this.constants['nativeBuildVersion'] = String(info.versionCode);
    if (info.appInfo.labelId > 0) {
      this.constants['applicationName'] = context.ability.resourceManager.getStringSync(info.appInfo.labelId);
    }
    this.methods.set('getInstallationTimeAsync', async (): Promise<number> => {
      const first = info.firstInstallTime ?? 0;
      return first > 0 ? first : info.installTime;
    });
    this.methods.set('getLastUpdateTimeAsync', async (): Promise<number> => info.updateTime);
  }
}
