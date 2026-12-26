import {
  AsyncFunction,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { getLauncher, requireLauncher } from '@expo-rnoh/expo-dev-menu-interface';

export class DevClientModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoDevClient');
      Function('isDevelopmentBuild', () => getLauncher(this.appContext.ability) !== undefined);
      Function('getCurrentProject', () => getLauncher(this.appContext.ability)?.current() ?? null);
      AsyncFunction('returnToLauncher', async (): Promise<undefined> => {
        const launcher = requireLauncher(this.appContext.ability);
        setTimeout(() => launcher.home(), 10);
        return undefined;
      });
    });
  }
}
