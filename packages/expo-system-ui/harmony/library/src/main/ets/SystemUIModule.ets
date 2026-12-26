import { window } from '@kit.ArkUI';
import { bundleManager, ConfigurationConstant } from '@kit.AbilityKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name
} from '@expo-rnoh/expo-modules-core';

const ROOT_VIEW_BACKGROUND_COLOR_KEY = 'expo.harmony.rootViewBackgroundColor';
const USER_INTERFACE_STYLE_KEY = 'expo.harmony.userInterfaceStyle';
const HEX_COLOR_RE = new RegExp('^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$');

function readAbilityMetadata(context: ExpoModuleContext, key: string): string | null {
  try {
    const entries: bundleManager.Metadata[] = context.ability.abilityInfo.metadata;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.name === key && entry.value.length > 0) {
        return entry.value;
      }
    }
  } catch (error) {
    const err = error as Error;
    console.warn(err.message);
  }
  return null;
}

function toSixDigitHex(color: string): string {
  const lowered = color.toLowerCase();
  if (lowered.length === 9) {
    return '#' + lowered.substring(3);
  }
  return lowered;
}

export class SystemUIModule extends Module {
  private color: string | null = null;
  private explicitlySet: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.applyConfiguredDefaults(context);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      const context = this.appContext;
      Name('ExpoSystemUI');
      AsyncFunction('getBackgroundColorAsync', async (): Promise<string | null> => this.color);
      AsyncFunction('setBackgroundColorAsync', async (args: Object[]): Promise<null> => {
        const value: Object | null | undefined = args.length > 0 ? args[0] : undefined;
        const host = await window.getLastWindow(context.ability);
        let windowColor: string;
        let hexColor: string;
        if (value === null) {
          const dark = context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK;
          windowColor = dark ? '#000000' : '#ffffff';
          hexColor = windowColor;
        } else if (typeof value === 'number' && Number.isInteger(value)) {
          const alpha = (value >>> 24) & 0xff;
          const rgb = (value & 0xffffff).toString(16).padStart(6, '0');
          windowColor = alpha === 0xff ? '#' + rgb : '#' + alpha.toString(16).padStart(2, '0') + rgb;
          hexColor = '#' + rgb;
        } else {
          throw new ExpoError('ERR_SYSTEM_UI_COLOR', 'Expected an integer color or null');
        }
        try {
          host.setWindowBackgroundColor(windowColor);
        } catch (error) {
          const err = error as Error;
          throw new ExpoError('ERR_SYSTEM_UI_WINDOW', err.message || 'Failed to set window background color');
        }
        this.explicitlySet = true;
        this.color = hexColor;
        return null;
      });
    });
  }

  private applyConfiguredDefaults(context: ExpoModuleContext): void {
    const style = readAbilityMetadata(context, USER_INTERFACE_STYLE_KEY);
    if (style !== null) {
      try {
        const appContext = context.ability.getApplicationContext();
        if (style === 'light') {
          appContext.setColorMode(ConfigurationConstant.ColorMode.COLOR_MODE_LIGHT);
        } else if (style === 'dark') {
          appContext.setColorMode(ConfigurationConstant.ColorMode.COLOR_MODE_DARK);
        } else if (style === 'automatic') {
          appContext.setColorMode(ConfigurationConstant.ColorMode.COLOR_MODE_NOT_SET);
        }
      } catch (error) {
        const err = error as Error;
        console.warn(err.message);
      }
    }

    const configuredColor = readAbilityMetadata(context, ROOT_VIEW_BACKGROUND_COLOR_KEY);
    if (configuredColor !== null && HEX_COLOR_RE.test(configuredColor)) {
      const normalizedHex = toSixDigitHex(configuredColor);
      window.getLastWindow(context.ability).then((host: window.Window) => {
        if (!this.explicitlySet) {
          host.setWindowBackgroundColor(configuredColor);
          this.color = normalizedHex;
        }
      }).catch((error: Error) => console.warn(error.message));
    }
  }
}
