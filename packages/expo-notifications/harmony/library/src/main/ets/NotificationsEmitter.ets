import { drainExpoPush } from './PushManager';
import { Want } from '@kit.AbilityKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore, Notice, Delivery } from './NotificationStore';

class Response {
  public actionIdentifier: string = 'expo.modules.notifications.actions.DEFAULT';
  public notification: Delivery;
  constructor(item: Notice) {this.notification = new Delivery(item);}
}

export class NotificationsEmitter extends ExpoModule {
  public name: string = 'ExpoNotificationsEmitter';
  private last: Response | null = null;
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('getLastNotificationResponse', () => this.last);
    this.syncMethods.set('clearLastNotificationResponse', () => {
      this.last = null;
      // The JS API notifies existing subscribers after this synchronous call.
      return null;
    });
  }
  public override observe(event: string, active: boolean): void {
    if (active) setTimeout(() => drainExpoPush(this.context), 0);
  }

  public override onWant(want: Want): void {
    const id = want.parameters?.['expoNotification'];
    if (typeof id !== 'string') return;
    const store = new NotificationStore(this.context);
    const posted = store.read('posted:' + id) as Delivery | null;
    const scheduled = store.read('schedule:' + id) as Notice | null;
    const notice = want.parameters?.['expoPosted'] === true ? posted?.request : (scheduled ?? posted?.request);
    if (notice) {
      this.last = new Response(notice);
      this.sendEvent('onDidReceiveNotificationResponse',this.last);
    }
  }
}
