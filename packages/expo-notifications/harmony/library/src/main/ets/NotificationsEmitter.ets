import { drainExpoPush } from './PushManager';
import { Want } from '@kit.AbilityKit';
import {
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnStartObserving,
  OnWant,
} from '@expo-rnoh/expo-modules-core';
import { NotificationStore, Notice, Delivery } from './NotificationStore';

class Response {
  public actionIdentifier: string = 'expo.modules.notifications.actions.DEFAULT';
  public notification: Delivery;
  constructor(item: Notice) {this.notification = new Delivery(item);}
}

export class NotificationsEmitter extends Module {
  private last: Response | null = null;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationsEmitter');
      Events('onDidReceiveNotification', 'onDidReceiveNotificationResponse', 'onNotificationsDeleted');
      Function('getLastNotificationResponse', (): Object | null => {
        return this.last;
      });
      Function('clearLastNotificationResponse', (): null => {
        this.last = null;
        // The JS API notifies existing subscribers after this synchronous call.
        return null;
      });
      OnStartObserving((_event: string) => {
        setTimeout(() => drainExpoPush(this.appContext), 0);
      });
      OnWant((want: Want) => {
        const id = want.parameters?.['expoNotification'];
        if (typeof id !== 'string') return;
        const store = new NotificationStore(this.appContext);
        const posted = store.read('posted:' + id) as Delivery | null;
        const scheduled = store.read('schedule:' + id) as Notice | null;
        const notice = want.parameters?.['expoPosted'] === true ? posted?.request : (scheduled ?? posted?.request);
        if (notice) {
          this.last = new Response(notice);
          this.sendEvent('onDidReceiveNotificationResponse', this.last);
        }
      });
    });
  }
}
