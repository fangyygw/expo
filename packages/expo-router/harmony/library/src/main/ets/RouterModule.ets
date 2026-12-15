import { ConfigurationConstant } from '@kit.AbilityKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

const roles: Record<string, string> = {
  'primary': 'ohos_id_color_emphasize', 'onprimary':'ohos_id_color_foreground_contrary',
  'surface':'ohos_id_color_background', 'background':'ohos_id_color_background',
  'onsurface':'ohos_id_color_text_primary', 'onbackground':'ohos_id_color_text_primary',
  'error':'ohos_id_color_warning','outline':'ohos_id_color_component_normal'
};
const light: Record<string,string> = {
  'primary':'#6750a4','onprimary':'#ffffff','background':'#fffbfe','surface':'#fffbfe',
  'onbackground':'#1c1b1f','onsurface':'#1c1b1f','error':'#b3261e','outline':'#79747e'
};
const dark: Record<string,string> = {
  'primary':'#d0bcff','onprimary':'#381e72','background':'#1c1b1f','surface':'#1c1b1f',
  'onbackground':'#e6e1e5','onsurface':'#e6e1e5','error':'#f2b8b5','outline':'#938f99'
};

export class RouterModule extends ExpoModule {
  public name: string = 'ExpoRouter';
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('Material3Color',(args: Object[]) => this.color(args,false));
    this.syncMethods.set('Material3DynamicColor',(args: Object[]) => this.color(args,true));
  }
  private color(args: Object[], dynamic: boolean): string | null {
    const key = String(args[0]).toLowerCase();
    const systemDark = this.context.ability.config.colorMode === ConfigurationConstant.ColorMode.COLOR_MODE_DARK;
    const night = args[1] === 'dark' || (args[1] !== 'light' && systemDark);
    if (dynamic && night === systemDark && roles[key]) {
      try {
        const color = this.context.ability.resourceManager.getColorByNameSync(roles[key]);
        return '#' + (color & 0xffffff).toString(16).padStart(6,'0');
      } catch (error) {
        return (night ? dark : light)[key] ?? null;
      }
    }
    return (night ? dark : light)[key] ?? null;
  }
}
