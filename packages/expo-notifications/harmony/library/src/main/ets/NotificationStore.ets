import { wantAgent } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import { notificationManager as notifications } from '@kit.NotificationKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class Notice {
  public identifier: string;
  public content: Record<string,Object>;
  public trigger: Object | null;
  public systemId: number = 0;
  public reminderId: number = -1;
  public due: number = 0;
  constructor(identifier: string, content: Record<string,Object>, trigger: Object | null) {
    this.identifier = identifier;
    this.content = content;
    this.trigger = trigger;
  }
}
export class Delivery {
  public date: number = Date.now();
  public request: Notice;
  constructor(request: Notice) { this.request = request; }
}
class Handling {
  public id: string;
  public notification: Delivery;
  constructor(notification: Delivery) {
    this.id = notification.request.identifier;
    this.notification = notification;
  }
}
export class NotificationStore {
  public prefs: preferences.Preferences;
  private context: ExpoModuleContext;
  constructor(context: ExpoModuleContext) {
    this.context = context;
    this.prefs = preferences.getPreferencesSync(context.ability,{name:'expo-notifications'});
  }
  public read(key: string): Object | null {
    return JSON.parse(this.prefs.getSync(key,'null') as string) as Object | null;
  }
  public save(key: string, data: Object | null): void {
    if (data === null) this.prefs.deleteSync(key);
    else this.prefs.putSync(key,JSON.stringify(data));
    this.prefs.flush().catch((error: Error) => console.warn(error.message));
  }
  public all(prefix: string): Object[] {
    const result: Object[] = [];
    const values = this.prefs.getAllSync() as Record<string,string>;
    Object.keys(values).forEach((key: string) => {
      if (key.startsWith(prefix)) result.push(JSON.parse(values[key]) as Object);
    });
    return result;
  }
  public nextId(): number {
    const value = 1 + (this.prefs.getSync('sequence', 1000) as number);
    this.prefs.putSync('sequence', value);
    return value;
  }

  public async publish(item: Notice): Promise<void> {
    const title = item.content['title'] as string;
    const body = item.content['body'] as string;
    const old = this.read('posted:' + item.identifier) as Delivery | null;
    if (old) item.systemId = old.request.systemId;
    const click = await wantAgent.getWantAgent({
      wants: [{
        bundleName: this.context.ability.applicationInfo.name,
        abilityName: this.context.ability.abilityInfo.name,
        parameters: { 'expoNotification': item.identifier, 'expoPosted': true }
      }],
      actionType: wantAgent.OperationType.START_ABILITY,
      requestCode: item.systemId,
      wantAgentFlags: [wantAgent.WantAgentFlags.UPDATE_PRESENT_FLAG]
    });
    const request: notifications.NotificationRequest = {
      wantAgent: click,
      tapDismissed: item.content['autoDismiss'] !== false,
      isOngoing: item.content['sticky'] === true,
      id: item.systemId,
      content: { notificationContentType: notifications.ContentType.NOTIFICATION_CONTENT_BASIC_TEXT,
        normal: {title: title ?? '', text: body ?? ''} }
    };
    await notifications.publish(request);
    this.save('posted:' + item.identifier, new Delivery(item));
  }
  public async deliver(item: Notice): Promise<void> {
    const delivery = new Delivery(item);
    this.context.sendModuleEvent('ExpoNotificationsEmitter', 'onDidReceiveNotification', delivery);
    if (this.context.observing.has('ExpoNotificationsHandlerModule:onHandleNotification')) {
      this.save('handling:' + item.identifier,item);
      const handling = new Handling(delivery);
      this.context.sendModuleEvent('ExpoNotificationsHandlerModule', 'onHandleNotification', handling);
      setTimeout(() => {
        const key = 'handling:' + item.identifier;
        const current = this.read(key) as Notice | null;
        if (current && current.systemId === item.systemId) {
          this.save(key, null);
          this.context.sendModuleEvent('ExpoNotificationsHandlerModule', 'onHandleNotificationTimeout', handling);
        }
      }, 3000);
    } else {
      await this.publish(item);
    }
  }
}
