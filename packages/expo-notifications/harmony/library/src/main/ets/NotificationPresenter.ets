import { notificationManager as notifications } from '@kit.NotificationKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { NotificationStore, Delivery, Notice } from './NotificationStore';

export class NotificationPresenter extends ExpoModule {
  public name: string = 'ExpoNotificationPresenter';
  constructor(context: ExpoModuleContext) {
    super(context);
    const store = new NotificationStore(context);
    this.methods.set('getPresentedNotificationsAsync', async () => {
      const ids = (await notifications.getActiveNotifications()).map((item: notifications.NotificationRequest) => item.id);
      const visible = (store.all('posted:') as Delivery[]).filter((item: Delivery) => ids.includes(item.request.systemId));
      for (const notice of store.all('schedule:') as Notice[]) {
        if (!ids.includes(notice.systemId) || visible.some((v: Delivery) => v.request.systemId === notice.systemId)) continue;
        const delivery = new Delivery(notice);
        delivery.date = notice.due;
        visible.push(delivery);
      }
      return visible;
    });
    this.methods.set('dismissNotificationAsync', async (args: Object[]): Promise<null> => {
      const key = 'posted:' + String(args[0]);
      const item = store.read(key) as Delivery | null;
      const notice = item?.request ?? (store.read('schedule:' + String(args[0])) as Notice | null);
      if (notice) await notifications.cancel(notice.systemId);
      store.save(key,null);
      return null;
    });
    this.methods.set('dismissAllNotificationsAsync', async (): Promise<null> => {
      await notifications.cancelAll();
      for (const item of store.all('posted:') as Delivery[]) store.save('posted:' + item.request.identifier,null);
      return null;
    });
  }
}
