import { window } from '@kit.ArkUI';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class Visibility {
  public visibility: string;
  public rawVisibility: number;
  constructor(hidden: boolean) {
    this.visibility = hidden ? 'hidden' : 'visible';
    this.rawVisibility = hidden ? 2 : 0;
  }
}

export class NavigationBarModule extends ExpoModule {
  public name: string = 'ExpoNavigationBar';
  private hidden: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getVisibilityAsync', async () => this.hidden ? 'hidden' : 'visible');
    this.methods.set('setStyle', async (args: Object[]): Promise<null> => {
      const host = await window.getLastWindow(context.ability);
      const color = args[0] === 'light' ? '#FFFFFF' : '#000000';
      await host.setWindowSystemBarProperties({navigationBarContentColor: color});
      return null;
    });
    this.methods.set('setHidden', async (args: Object[]): Promise<null> => {
      const hidden = args[0] === true;
      const host = await window.getLastWindow(context.ability);
      await host.setSpecificSystemBarEnabled('navigationIndicator', !hidden);
      if (this.hidden !== hidden) {
        this.hidden = hidden;
        this.sendEvent('ExpoNavigationBar.didChange', new Visibility(hidden));
      }
      return null;
    });
  }
}
