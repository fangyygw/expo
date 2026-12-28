import { identifier } from '@kit.AdsKit';
import {
  AsyncFunction,
  ExpoModuleContext,
  ExpoPermission,
  ExpoPermissions,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersForeground,
  OnCreate,
  OnDestroy
} from '@expo-rnoh/expo-modules-core';

export class TrackingTransparencyModule extends Module {
  private advertisingId: string | null = null;
  private permissions: ExpoPermissions;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.permissions = new ExpoPermissions(context);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoTrackingTransparency');
      OnCreate(() => {
        void this.refreshAdvertisingId();
      });
      OnAppEntersForeground(() => {
        void this.refreshAdvertisingId();
      });
      AsyncFunction('getPermissionsAsync', () => this.access(false));
      AsyncFunction('requestPermissionsAsync', () => this.access(true));
      Function('getAdvertisingId', (): string | null => {
        if (
          !canIUse('SystemCapability.Advertising.OAID') ||
          !this.permissions.check('ohos.permission.APP_TRACKING_CONSENT').granted
        ) {
          this.advertisingId = null;
        }
        return this.advertisingId;
      });
      OnDestroy(() => {
        this.advertisingId = null;
      });
    });
  }

  private async refreshAdvertisingId(): Promise<void> {
    if (
      !canIUse('SystemCapability.Advertising.OAID') ||
      !this.permissions.check('ohos.permission.APP_TRACKING_CONSENT').granted
    ) {
      this.advertisingId = null;
      return;
    }
    try {
      this.advertisingId = await identifier.getOAID();
    } catch {
      this.advertisingId = null;
    }
  }

  private async access(request: boolean): Promise<ExpoPermission> {
    const state = request ? await this.permissions.request(['ohos.permission.APP_TRACKING_CONSENT']) :
      this.permissions.check('ohos.permission.APP_TRACKING_CONSENT');
    if (state.granted && canIUse('SystemCapability.Advertising.OAID')) {
      try {
        this.advertisingId = await identifier.getOAID();
      } catch {
        this.advertisingId = null;
      }
    } else {
      this.advertisingId = null;
    }
    return state;
  }
}
