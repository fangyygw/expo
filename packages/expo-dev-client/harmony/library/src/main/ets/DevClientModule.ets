import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { getLauncher, requireLauncher } from '@expo-rnoh/expo-dev-menu-interface';

export class DevClientModule extends ExpoModule {
  public name: string = 'ExpoDevClient';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('isDevelopmentBuild', () => getLauncher(context.ability) !== undefined);
    this.syncMethods.set('getCurrentProject', () => getLauncher(context.ability)?.current() ?? null);
    this.methods.set('returnToLauncher', async (): Promise<undefined> => {
      const launcher = requireLauncher(context.ability);
      setTimeout(() => launcher.home(), 10);
      return undefined;
    });
  }
}
