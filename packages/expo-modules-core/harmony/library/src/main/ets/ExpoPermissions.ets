import { abilityAccessCtrl, Permissions } from '@kit.AbilityKit';
import { ExpoModuleContext } from './ExpoModule';

export class ExpoPermission {
  public granted: boolean;
  public status: string;
  public expires: string = 'never';
  public canAskAgain: boolean;
  public accessPrivileges?: string;

  constructor(granted: boolean, canAsk: boolean, asked: boolean = true) {
    this.granted = granted;
    this.status = granted ? 'granted' : (asked ? 'denied' : 'undetermined');
    this.canAskAgain = granted || canAsk;
  }
}

export class ExpoPermissions {
  private context: ExpoModuleContext;
  private previous: Map<string, boolean> = new Map();
  constructor(context: ExpoModuleContext) {
    this.context = context;
  }

  public check(name: Permissions): ExpoPermission {
    const token = this.context.ability.applicationInfo.accessTokenId;
    const value = abilityAccessCtrl.createAtManager().checkAccessTokenSync(token, name);
    const granted = value === abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED;
    return new ExpoPermission(granted, this.previous.get(name) ?? true, this.previous.has(name));
  }

  public async request(names: Permissions[]): Promise<ExpoPermission> {
    if (names.length === 0) {
      return new ExpoPermission(true, true, false);
    }
    const result = await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(this.context.ability, names);
    names.forEach((name: Permissions, index: number) => {
      this.previous.set(name, result.dialogShownResults?.[index] ?? false);
    });
    let firstDenied: ExpoPermission | null = null;
    for (let i = 0; i < names.length; i++) {
      const checked = this.check(names[i]);
      if (!checked.granted && firstDenied === null) {
        firstDenied = checked;
      }
    }
    return firstDenied ?? this.check(names[0]);
  }
}
