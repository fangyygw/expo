import { window } from '@kit.ArkUI';
import {
  AsyncFunction,
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

class Visibility {
  public visibility: string;
  public rawVisibility: number;
  constructor(hidden: boolean) {
    this.visibility = hidden ? 'hidden' : 'visible';
    this.rawVisibility = hidden ? 2 : 0;
  }
}

export class NavigationBarModule extends Module {
  private hidden: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNavigationBar');
      Events('ExpoNavigationBar.didChange');
      AsyncFunction('getVisibilityAsync', async () => this.hidden ? 'hidden' : 'visible');
      AsyncFunction('setStyle', async (args: Object[]): Promise<null> => {
        const host = await window.getLastWindow(this.appContext.ability);
        const color = args[0] === 'light' ? '#FFFFFF' : '#000000';
        await host.setWindowSystemBarProperties({navigationBarContentColor: color});
        return null;
      });
      AsyncFunction('setHidden', async (args: Object[]): Promise<null> => {
        const hidden = args[0] === true;
        const host = await window.getLastWindow(this.appContext.ability);
        await host.setSpecificSystemBarEnabled('navigationIndicator', !hidden);
        if (this.hidden !== hidden) {
          this.hidden = hidden;
          this.sendEvent('ExpoNavigationBar.didChange', new Visibility(hidden));
        }
        return null;
      });
    });
  }
}
