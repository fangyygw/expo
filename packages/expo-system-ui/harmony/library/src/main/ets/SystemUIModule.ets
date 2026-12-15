import { window } from '@kit.ArkUI';
import { ConfigurationConstant } from '@kit.AbilityKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class SystemUIModule extends ExpoModule {
  public name: string = 'ExpoSystemUI';
  private color: string | null = null;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getBackgroundColorAsync', async (): Promise<string | null> => this.color);
    this.methods.set('setBackgroundColorAsync', async (args: Object[]): Promise<null> => {
      const value = args[0];
      const host = await window.getLastWindow(context.ability);
      let color: string;
      if (value === null) {
        const dark = context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK;
        color = dark ? '#000000' : '#ffffff';
      } else if (typeof value === 'number' && Number.isInteger(value)) {
        color = '#' + (value & 0xffffff).toString(16).padStart(6, '0');
      } else {
        throw new ExpoError('ERR_SYSTEM_UI_COLOR', 'Expected an integer color or null');
      }
      host.setWindowBackgroundColor(color);
      this.color = color;
      return null;
    });
  }
}
