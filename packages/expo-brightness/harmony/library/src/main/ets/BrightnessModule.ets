import { abilityAccessCtrl } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';
import { settings } from '@kit.BasicServicesKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class WritePermission {
  public status: string;
  public granted: boolean;
  public canAskAgain: boolean = false;
  public expires: string = 'never';

  constructor(context: ExpoModuleContext) {
    const token = context.ability.applicationInfo.accessTokenId;
    const access = abilityAccessCtrl.createAtManager().checkAccessTokenSync(token, 'ohos.permission.MANAGE_SETTINGS');
    this.granted = access === abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED;
    this.status = this.granted ? 'granted' : 'denied';
  }
}

function normalized(value: Object): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ExpoError('ERR_BRIGHTNESS_VALUE', 'Expected a finite brightness');
  }
  return Math.max(0, Math.min(value, 1));
}

export class BrightnessModule extends ExpoModule {
  public name: string = 'ExpoBrightness';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('getPermissionsAsync', async (): Promise<WritePermission> => new WritePermission(context));
    // A normal application cannot prompt for the privileged system-settings capability.
    this.methods.set('requestPermissionsAsync', async (): Promise<WritePermission> => new WritePermission(context));
    this.methods.set('getBrightnessAsync', async (): Promise<number> => {
      const value = await this.windowValue();
      return value < 0 ? await this.systemValue() : value;
    });
    this.methods.set('setBrightnessAsync', (args: Object[]) => this.setWindow(normalized(args[0])));
    this.methods.set('restoreSystemBrightnessAsync', () => this.setWindow(-1));
    this.methods.set('isUsingSystemBrightnessAsync', async (): Promise<boolean> => (await this.windowValue()) < 0);
    this.methods.set('getSystemBrightnessAsync', () => this.systemValue());
    this.methods.set('setSystemBrightnessAsync', (args: Object[]) => {
      return this.write(settings.display.SCREEN_BRIGHTNESS_STATUS, Math.round(normalized(args[0]) * 255));
    });
    this.methods.set('getSystemBrightnessModeAsync', async (): Promise<number> => {
      const mode = await settings.getValue(context.ability, settings.display.AUTO_SCREEN_BRIGHTNESS);
      return mode === '1' ? 1 : mode === '0' ? 2 : 0;
    });
    this.methods.set('setSystemBrightnessModeAsync', (args: Object[]) => {
      if (args[0] !== 1 && args[0] !== 2) {
        throw new ExpoError('ERR_BRIGHTNESS_MODE', 'Invalid brightness mode');
      }
      return this.write(settings.display.AUTO_SCREEN_BRIGHTNESS, args[0] === 1 ? 1 : 0);
    });
  }

  private async write(key: string, value: number): Promise<null> {
    if (!new WritePermission(this.context).granted) {
      throw new ExpoError('ERR_BRIGHTNESS_PERMISSION', 'System settings permission is required');
    }
    if (!(await settings.setValue(this.context.ability, key, String(value)))) {
      throw new ExpoError('ERR_BRIGHTNESS_WRITE', 'System declined brightness update');
    }
    return null;
  }

  private async systemValue(): Promise<number> {
    const value = await settings.getValue(this.context.ability, settings.display.SCREEN_BRIGHTNESS_STATUS);
    return normalized(Number(value) / 255);
  }

  private async setWindow(value: number): Promise<null> {
    const host = await window.getLastWindow(this.context.ability);
    await host.setWindowBrightness(value);
    return null;
  }

  private async windowValue(): Promise<number> {
    const host = await window.getLastWindow(this.context.ability);
    return host.getWindowProperties().brightness;
  }
}
