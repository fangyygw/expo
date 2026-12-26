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
      AsyncFunction('getPermissionsAsync', () => this.access(false));
      AsyncFunction('requestPermissionsAsync', () => this.access(true));
      Function('getAdvertisingId', (): string | null => {
        if (!this.permissions.check('ohos.permission.APP_TRACKING_CONSENT').granted) {
          this.advertisingId = null;
        }
        return this.advertisingId;
      });
      OnDestroy(() => {
        this.advertisingId = null;
      });
    });
  }

  private async access(request: boolean): Promise<ExpoPermission> {
    const state = request ? await this.permissions.request(['ohos.permission.APP_TRACKING_CONSENT']) :
      this.permissions.check('ohos.permission.APP_TRACKING_CONSENT');
    if (state.granted) {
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
