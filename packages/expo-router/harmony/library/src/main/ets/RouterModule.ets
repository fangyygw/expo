import { ConfigurationConstant } from '@kit.AbilityKit';
import {
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

const ROLES: Record<string, string> = {
  'primary': 'ohos_id_color_emphasize',
  'onprimary': 'ohos_id_color_foreground_contrary',
  'surface': 'ohos_id_color_background',
  'background': 'ohos_id_color_background',
  'onsurface': 'ohos_id_color_text_primary',
  'onbackground': 'ohos_id_color_text_primary',
  'error': 'ohos_id_color_warning',
  'outline': 'ohos_id_color_component_normal',
};

const LIGHT_PALETTE: Record<string, string> = {
  'primary': '#6750a4',
  'onprimary': '#ffffff',
  'primarycontainer': '#eaddff',
  'onprimarycontainer': '#21005d',
  'primaryinverse': '#d0bcff',
  'primaryfixed': '#eaddff',
  'primaryfixeddim': '#d0bcff',
  'onprimaryfixed': '#21005d',
  'onprimaryfixedvariant': '#4f378b',
  'secondary': '#625b71',
  'onsecondary': '#ffffff',
  'secondarycontainer': '#e8def8',
  'onsecondarycontainer': '#1d192b',
  'secondaryfixed': '#e8def8',
  'secondaryfixeddim': '#ccc2dc',
  'onsecondaryfixed': '#1d192b',
  'onsecondaryfixedvariant': '#4a4458',
  'tertiary': '#7d5260',
  'ontertiary': '#ffffff',
  'tertiarycontainer': '#ffd8e4',
  'ontertiarycontainer': '#31111d',
  'tertiaryfixed': '#ffd8e4',
  'tertiaryfixeddim': '#efb8c8',
  'ontertiaryfixed': '#31111d',
  'ontertiaryfixedvariant': '#633b48',
  'error': '#b3261e',
  'onerror': '#ffffff',
  'errorcontainer': '#f9dedc',
  'onerrorcontainer': '#410e0b',
  'outline': '#79747e',
  'outlinevariant': '#cac4d0',
  'background': '#fffbfe',
  'onbackground': '#1c1b1f',
  'surface': '#fef7ff',
  'onsurface': '#1d1b20',
  'surfacevariant': '#e7e0ec',
  'onsurfacevariant': '#49454f',
  'surfaceinverse': '#322f35',
  'onsurfaceinverse': '#f5eff7',
  'surfacebright': '#fef7ff',
  'surfacedim': '#ded8e1',
  'surfacecontainer': '#f3edf7',
  'surfacecontainerlow': '#f7f2fa',
  'surfacecontainerlowest': '#ffffff',
  'surfacecontainerhigh': '#ece6f0',
  'surfacecontainerhighest': '#e6e0e9',
};

const DARK_PALETTE: Record<string, string> = {
  'primary': '#d0bcff',
  'onprimary': '#381e72',
  'primarycontainer': '#4f378b',
  'onprimarycontainer': '#eaddff',
  'primaryinverse': '#6750a4',
  'primaryfixed': '#eaddff',
  'primaryfixeddim': '#d0bcff',
  'onprimaryfixed': '#21005d',
  'onprimaryfixedvariant': '#4f378b',
  'secondary': '#ccc2dc',
  'onsecondary': '#332d41',
  'secondarycontainer': '#4a4458',
  'onsecondarycontainer': '#e8def8',
  'secondaryfixed': '#e8def8',
  'secondaryfixeddim': '#ccc2dc',
  'onsecondaryfixed': '#1d192b',
  'onsecondaryfixedvariant': '#4a4458',
  'tertiary': '#efb8c8',
  'ontertiary': '#492532',
  'tertiarycontainer': '#633b48',
  'ontertiarycontainer': '#ffd8e4',
  'tertiaryfixed': '#ffd8e4',
  'tertiaryfixeddim': '#efb8c8',
  'ontertiaryfixed': '#31111d',
  'ontertiaryfixedvariant': '#633b48',
  'error': '#f2b8b5',
  'onerror': '#601410',
  'errorcontainer': '#8c1d18',
  'onerrorcontainer': '#f9dedc',
  'outline': '#938f99',
  'outlinevariant': '#49454f',
  'background': '#1c1b1f',
  'onbackground': '#e6e1e5',
  'surface': '#141218',
  'onsurface': '#e6e0e9',
  'surfacevariant': '#49454f',
  'onsurfacevariant': '#cac4d0',
  'surfaceinverse': '#e6e0e9',
  'onsurfaceinverse': '#322f35',
  'surfacebright': '#3b383e',
  'surfacedim': '#141218',
  'surfacecontainer': '#211f26',
  'surfacecontainerlow': '#1d1b20',
  'surfacecontainerlowest': '#0f0d13',
  'surfacecontainerhigh': '#2b2930',
  'surfacecontainerhighest': '#36343b',
};

export class RouterModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoRouter');
      Function('Material3Color', (args: Object[]) => this.color(args, false));
      Function('Material3DynamicColor', (args: Object[]) => this.color(args, true));
    });
  }

  private color(args: Object[], dynamic: boolean): string | null {
    if (args.length === 0 || args[0] === null || args[0] === undefined) {
      return null;
    }
    const key = String(args[0]).toLowerCase();
    const scheme = args.length > 1 && args[1] !== null && args[1] !== undefined
      ? String(args[1])
      : 'unspecified';
    let isSystemDark = false;
    try {
      isSystemDark =
        this.context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK;
    } catch (error) {
      isSystemDark = false;
    }
    const isNight = scheme === 'dark' || (scheme !== 'light' && isSystemDark);
    const roleName = ROLES[key];
    if (dynamic && isNight === isSystemDark && roleName !== undefined) {
      try {
        const value = this.context.ability.resourceManager.getColorByNameSync(roleName);
        return '#' + (value & 0xffffff).toString(16).padStart(6, '0');
      } catch (error) {
        return (isNight ? DARK_PALETTE : LIGHT_PALETTE)[key] ?? null;
      }
    }
    return (isNight ? DARK_PALETTE : LIGHT_PALETTE)[key] ?? null;
  }
}
