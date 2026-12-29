import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import { notificationManager as notifications } from '@kit.NotificationKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore } from './NotificationStore';

export class BadgeModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBadgeModule');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('getBadgeCountAsync', async (): Promise<Object> => {
        if (deviceInfo.sdkApiVersion >= 22) {
          try {
            const count = await notifications.getBadgeNumber();
            store.save('badge', count);
            return count;
          } catch (_err) {
            // Fall back to persisted value if querying OS badge fails.
          }
        }
        return store.read('badge') ?? 0;
      });
      AsyncFunction('setBadgeCountAsync', async (args: Object[]): Promise<boolean> => {
        const raw = args.length > 0 ? args[0] : undefined;
        if (typeof raw !== 'number' || !Number.isFinite(raw as number)) {
          throw new ExpoError('ERR_BADGE_INVALID', 'Badge count must be a finite number');
        }
        const value = Math.max(0, Math.floor(raw as number));
        try {
          await notifications.setBadgeNumber(value);
        } catch (error) {
          const code = (error as BusinessError).code;
          if (code === 801) {
            return false;
          }
          throw error as Error;
        }
        store.save('badge', value);
        return true;
      });
    });
  }
}
