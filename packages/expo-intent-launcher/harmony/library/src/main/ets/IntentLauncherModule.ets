import { bundleManager, Want } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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

export class IntentLauncherModule extends ExpoModule {
  public name: string = 'ExpoIntentLauncher';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('startActivity', async (args: Object[]) => {
      const options = args[1] as Params;
      const want: Want = {
        action: args[0] as string,
        bundleName: options?.packageName,
        abilityName: options?.className,
        uri: options?.data,
        type: options?.type,
        parameters: options?.extra
      };
      if (options?.category) want.entities = [options.category];
      const result = await context.ability.startAbilityForResult(want);
      return new Result(result.resultCode, result.want);
    });
    this.syncMethods.set('openApplication', (args: Object[]) => {
      const want = bundleManager.getLaunchWantForBundleSync(args[0] as string);
      context.ability.startAbility(want).catch((err: Error) => console.warn(err.message));
      return null;
    });
    this.methods.set('getApplicationIcon', async (args: Object[]) => {
      const bundle = args[0] as string;
      if (context.ability.applicationInfo.name !== bundle) return '';
      const bytes = await context.ability.resourceManager.getMediaContent(context.ability.applicationInfo.iconId);
      return 'data:image/png;base64,' + await new util.Base64Helper().encodeToString(bytes);
    });
  }
}
