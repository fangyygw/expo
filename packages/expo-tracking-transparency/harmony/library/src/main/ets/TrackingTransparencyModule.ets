import { identifier } from '@kit.AdsKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { ExpoPermission, ExpoPermissions } from '@expo-rnoh/expo-modules-core';

export class TrackingTransparencyModule extends ExpoModule {
  public name: string = 'ExpoTrackingTransparency';
  private advertisingId: string | null = null;
  private permissions: ExpoPermissions;
  constructor(context: ExpoModuleContext) {
    super(context);
    this.permissions = new ExpoPermissions(context);
    this.methods.set('getPermissionsAsync', () => this.access(false));
    this.methods.set('requestPermissionsAsync', () => this.access(true));
    this.syncMethods.set('getAdvertisingId', () => {
      if (!this.permissions.check('ohos.permission.APP_TRACKING_CONSENT').granted) this.advertisingId = null;
      return this.advertisingId;
    });
  }

  private async access(request: boolean): Promise<ExpoPermission> {
    const state = request ? await this.permissions.request(['ohos.permission.APP_TRACKING_CONSENT']) :
      this.permissions.check('ohos.permission.APP_TRACKING_CONSENT');
    this.advertisingId = state.granted ? await identifier.getOAID() : null;
    return state;
  }
  public override destroy(): void { this.advertisingId = null; }
}
