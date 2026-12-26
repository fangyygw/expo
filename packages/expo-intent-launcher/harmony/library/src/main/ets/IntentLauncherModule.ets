import { bundleManager, Want } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { BusinessError } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface Params {
  type?: string;
  extra?: Record<string, Object>;
  data?: string;
  category?: string;
  packageName?: string;
  className?: string;
}

class Result {
  public resultCode: number;
  public data?: string;
  public extra?: Record<string, Object>;
  constructor(code: number, want?: Want) {
    this.resultCode = code === 0 ? -1 : code === -1 ? 0 : code;
    this.data = want?.uri;
    this.extra = want?.parameters;
  }
}

export class IntentLauncherModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoIntentLauncher');
      AsyncFunction('startActivity', async (args: Object[]) => {
        const emptyParams: Params = {};
        const options = (args[1] as Params | undefined) ?? emptyParams;
        const want: Want = {
          action: args[0] as string,
          bundleName: options.packageName,
          abilityName: options.className,
          uri: options.data,
          type: options.type,
          parameters: options.extra,
        };
        if (options.category) want.entities = [options.category];
        try {
          const result = await this.appContext.ability.startAbilityForResult(want);
          return new Result(result.resultCode, result.want);
        } catch (error) {
          const err = error as BusinessError;
          throw new ExpoError('ERR_INTENT_LAUNCHER', err.message);
        }
      });
      Function('openApplication', (args: Object[]) => {
        const bundle = ((args[0] as string | undefined) ?? '').trim();
        if (!bundle) {
          throw new ExpoError('ERR_INTENT_LAUNCHER', 'Package name must be a non-empty string');
        }
        let want: Want;
        if (bundle === this.appContext.ability.applicationInfo.name) {
          want = bundleManager.getLaunchWant();
        } else {
          try {
            want = bundleManager.getLaunchWantForBundleSync(bundle);
          } catch (error) {
            const err = error as BusinessError;
            if (err.code === 201) {
              throw new ExpoError(
                'ERR_INTENT_LAUNCHER_PERMISSION',
                'HarmonyOS blocks launching third-party apps by packageName without ohos.permission.GET_BUNDLE_INFO_PRIVILEGED; use App Linking or startActivityAsync'
              );
            }
            if (err.code === 17700001) {
              throw new ExpoError('ERR_PACKAGE_NOT_FOUND', 'Application not found: ' + bundle);
            }
            throw new ExpoError('ERR_INTENT_LAUNCHER', err.message);
          }
        }
        this.appContext.ability.startAbility(want).catch((err: Error) => console.warn(err.message));
        return null;
      });
      AsyncFunction('getApplicationIcon', async (args: Object[]) => {
        const bundle = args[0] as string;
        if (this.appContext.ability.applicationInfo.name !== bundle) return '';
        const bytes = await this.appContext.ability.resourceManager.getMediaContent(
          this.appContext.ability.applicationInfo.iconId
        );
        return 'data:image/png;base64,' + await new util.Base64Helper().encodeToString(bytes);
      });
    });
  }
}
