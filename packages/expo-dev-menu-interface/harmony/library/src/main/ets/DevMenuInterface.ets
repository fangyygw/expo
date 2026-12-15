import { common } from '@kit.AbilityKit';
import { ExpoError } from '@expo-rnoh/expo-modules-core';

export interface MenuItem {
  name: string;
  shouldCollapse?: boolean;
}

// Keep the UIAbility and its launcher isolated from other React Native surfaces.
export interface Launcher {
  load: (url: string) => void;
  home: () => void;
  current: () => string;
}

const launchers: WeakMap<common.UIAbilityContext, Launcher> = new WeakMap();

export function registerLauncher(context: common.UIAbilityContext, launcher?: Launcher): void {
  if (launcher) launchers.set(context, launcher);
  else launchers.delete(context);
}

export function getLauncher(context: common.UIAbilityContext): Launcher | undefined {
  return launchers.get(context);
}

export function requireLauncher(context: common.UIAbilityContext): Launcher {
  const launcher = getLauncher(context);
  if (!launcher) throw new ExpoError('ERR_DEV_CLIENT_DISABLED', 'Build with --dev-client to use Metro');
  return launcher;
}

export function checkedItems(items: MenuItem[]): MenuItem[] {
  const names: Set<string> = new Set();
  for (const item of items) {
    if (typeof item?.name !== 'string' || !item.name.trim() || names.has(item.name)) {
      throw new ExpoError('ERR_DEV_MENU_ITEM', 'Menu entries need distinct nonempty names');
    }
    names.add(item.name);
  }
  return items;
}
