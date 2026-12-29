import { BusinessError } from '@kit.BasicServicesKit';
import { notificationManager as notifications } from '@kit.NotificationKit';
import {
  AsyncFunction,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';
import {
  Delivery,
  Notice,
  NotificationStore,
  PublicDelivery,
} from './NotificationStore';

export class NotificationPresenter extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationPresenter');
      const store = new NotificationStore(this.appContext);
      AsyncFunction('getPresentedNotificationsAsync', async (): Promise<PublicDelivery[]> => {
        const active = await notifications.getActiveNotifications();
        const activeIds: Set<number> = new Set();
        for (let i = 0; i < active.length; i++) {
          const reqId = active[i].id;
          if (typeof reqId === 'number') {
            activeIds.add(reqId);
          }
        }
        const matchedIds: Set<number> = new Set();
        const visible: PublicDelivery[] = [];
        for (const item of store.all('posted:') as Delivery[]) {
          if (activeIds.has(item.request.systemId)) {
            matchedIds.add(item.request.systemId);
            visible.push(store.toPublicDelivery(item));
          } else {
            store.save('posted:' + item.request.identifier, null);
          }
        }
        for (const notice of store.all('schedule:') as Notice[]) {
          if (!activeIds.has(notice.systemId) || matchedIds.has(notice.systemId)) {
            continue;
          }
          matchedIds.add(notice.systemId);
          const delivery = new Delivery(notice);
          delivery.date = notice.due;
          visible.push(store.toPublicDelivery(delivery));
        }
        for (let i = 0; i < active.length; i++) {
          const req = active[i];
          if (typeof req.id !== 'number' || matchedIds.has(req.id)) {
            continue;
          }
          const content: Record<string, Object> = {};
          const normal = req.content?.normal;
          if (normal !== undefined) {
            content['title'] = normal.title;
            content['body'] = normal.text;
            if (normal.additionalText !== undefined && normal.additionalText.length > 0) {
              content['subtitle'] = normal.additionalText;
            }
          }
          const trigger: Record<string, Object> = { 'type': 'push' };
          const synthetic = new Notice('system:' + String(req.id), content, trigger);
          synthetic.systemId = req.id;
          const delivery = new Delivery(synthetic);
          if (typeof req.deliveryTime === 'number' && req.deliveryTime > 0) {
            delivery.date = req.deliveryTime;
          }
          visible.push(store.toPublicDelivery(delivery));
        }
        return visible;
      });
      AsyncFunction('dismissNotificationAsync', async (args: Object[]): Promise<null> => {
        const id = String(args[0]);
        const key = 'posted:' + id;
        const item = store.read(key) as Delivery | null;
        const notice = item?.request ?? (store.read('schedule:' + id) as Notice | null);
        let systemId: number | null = notice !== null ? notice.systemId : null;
        if (systemId === null && id.startsWith('system:')) {
          const parsed = Number.parseInt(id.substring('system:'.length), 10);
          if (Number.isFinite(parsed)) {
            systemId = parsed;
          }
        }
        if (systemId !== null) {
          try {
            await notifications.cancel(systemId);
          } catch (error) {
            const code = (error as BusinessError).code;
            if (code !== 1600007) {
              throw error as Error;
            }
          }
        }
        store.save(key, null);
        return null;
      });
      AsyncFunction('dismissAllNotificationsAsync', async (): Promise<null> => {
        await notifications.cancelAll();
        for (const item of store.all('posted:') as Delivery[]) {
          store.save('posted:' + item.request.identifier, null);
        }
        return null;
      });
    });
  }
}
