import { abilityAccessCtrl } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';
import { BusinessError, settings } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

const BRIGHTNESS_CHANGE_EVENT: string = 'Expo.brightnessDidChange';

class WritePermission {
  public status: string;
  public granted: boolean;
  public canAskAgain: boolean = false;
  public expires: string = 'never';

  constructor(context: ExpoModuleContext) {
    let granted = false;
    try {
      const token = context.ability.applicationInfo.accessTokenId;
      const access = abilityAccessCtrl
        .createAtManager()
        .checkAccessTokenSync(token, 'ohos.permission.MANAGE_SETTINGS');
      granted = access === abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED;
    } catch (_error) {
      granted = false;
    }
    this.granted = granted;
    this.status = this.granted ? 'granted' : 'denied';
  }
}

function normalized(value: Object | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ExpoError('ERR_BRIGHTNESS_VALUE', 'Expected a finite brightness');
  }
  return Math.max(0, Math.min(value, 1));
}

function cleanSettingValue(value: string | null | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

function formatError(prefix: string, error: Object): string {
  const err = error as BusinessError;
  const code = err?.code;
  const message = err?.message;
  if (code !== undefined && message) {
    return `${prefix} (${code}): ${message}`;
  }
  if (message) {
    return `${prefix}: ${message}`;
  }
  return prefix;
}

export class BrightnessModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBrightness');
      Events(BRIGHTNESS_CHANGE_EVENT);
      AsyncFunction('getPermissionsAsync', async (): Promise<WritePermission> => {
        return new WritePermission(this.context);
      });
      // Normal third-party HarmonyOS apps cannot request the system-only MANAGE_SETTINGS permission.
      AsyncFunction('requestPermissionsAsync', async (): Promise<WritePermission> => {
        return new WritePermission(this.context);
      });
      AsyncFunction('getBrightnessAsync', async (): Promise<number> => {
        const value = await this.windowValue();
        return value < 0 ? await this.systemValue() : value;
      });
      AsyncFunction('setBrightnessAsync', (args: Object[]) =>
        this.setWindow(normalized(args.length > 0 ? args[0] : undefined))
      );
      AsyncFunction('restoreSystemBrightnessAsync', () => this.setWindow(-1));
      AsyncFunction('isUsingSystemBrightnessAsync', async (): Promise<boolean> => (await this.windowValue()) < 0);
      AsyncFunction('getSystemBrightnessAsync', () => this.systemValue());
      AsyncFunction('setSystemBrightnessAsync', async (args: Object[]): Promise<null> => {
        const level = Math.round(normalized(args.length > 0 ? args[0] : undefined) * 255);
        // Match upstream behavior: setting system brightness switches mode to MANUAL first.
        await this.write(
          settings.display.AUTO_SCREEN_BRIGHTNESS,
          settings.display.MANUAL_SCREEN_BRIGHTNESS_MODE
        );
        return await this.write(settings.display.SCREEN_BRIGHTNESS_STATUS, level);
      });
      AsyncFunction('getSystemBrightnessModeAsync', async (): Promise<number> => {
        try {
          const mode = cleanSettingValue(
            await settings.getValue(this.context.ability, settings.display.AUTO_SCREEN_BRIGHTNESS)
          );
          if (mode === String(settings.display.AUTO_SCREEN_BRIGHTNESS_MODE)) {
            return 1;
          }
          if (mode === String(settings.display.MANUAL_SCREEN_BRIGHTNESS_MODE)) {
            return 2;
          }
          return 0;
        } catch (_error) {
          return 0;
        }
      });
      AsyncFunction('setSystemBrightnessModeAsync', (args: Object[]) => {
        if (args.length === 0 || (args[0] !== 1 && args[0] !== 2)) {
          throw new ExpoError('ERR_BRIGHTNESS_MODE', 'Invalid brightness mode');
        }
        const nativeMode =
          args[0] === 1
            ? settings.display.AUTO_SCREEN_BRIGHTNESS_MODE
            : settings.display.MANUAL_SCREEN_BRIGHTNESS_MODE;
        return this.write(settings.display.AUTO_SCREEN_BRIGHTNESS, nativeMode);
      });
    });
  }

  private async write(key: string, value: number): Promise<null> {
    if (!new WritePermission(this.context).granted) {
      throw new ExpoError('ERR_BRIGHTNESS_PERMISSION', 'System settings permission is required');
    }
    try {
      const ok = await settings.setValue(this.context.ability, key, String(value));
      if (!ok) {
        throw new ExpoError('ERR_BRIGHTNESS_WRITE', 'System declined brightness update');
      }
      return null;
    } catch (error) {
      if (error instanceof ExpoError) {
        throw error;
      }
      throw new ExpoError('ERR_BRIGHTNESS_WRITE', formatError('Failed to write system brightness', error));
    }
  }

  private async systemValue(): Promise<number> {
    try {
      const raw = cleanSettingValue(
        await settings.getValue(this.context.ability, settings.display.SCREEN_BRIGHTNESS_STATUS)
      );
      if (raw.length === 0) {
        throw new ExpoError('ERR_BRIGHTNESS_SYSTEM', 'System brightness value is empty');
      }
      const parsed = Number.parseFloat(raw);
      if (!Number.isFinite(parsed)) {
        throw new ExpoError('ERR_BRIGHTNESS_SYSTEM', `Invalid system brightness value: ${raw}`);
      }
      return normalized(parsed / 255);
    } catch (error) {
      if (error instanceof ExpoError) {
        throw error;
      }
      throw new ExpoError('ERR_BRIGHTNESS_SYSTEM', formatError('Failed to read system brightness', error));
    }
  }

  private async setWindow(value: number): Promise<null> {
    try {
      const host = await window.getLastWindow(this.context.ability);
      await host.setWindowBrightness(value);
      return null;
    } catch (error) {
      throw new ExpoError('ERR_BRIGHTNESS', formatError('Failed to set window brightness', error));
    }
  }

  private async windowValue(): Promise<number> {
    try {
      const host = await window.getLastWindow(this.context.ability);
      return host.getWindowProperties().brightness;
    } catch (error) {
      throw new ExpoError('ERR_BRIGHTNESS', formatError('Failed to get window brightness', error));
    }
  }
}
