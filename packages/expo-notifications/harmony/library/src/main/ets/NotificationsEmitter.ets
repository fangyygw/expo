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
import {
  Delivery,
  Notice,
  NotificationStore,
  PublicDelivery,
} from './NotificationStore';

const DEFAULT_ACTION_IDENTIFIER: string = 'expo.modules.notifications.actions.DEFAULT';
const MAX_PENDING_RESPONSES: number = 16;

class NotificationResponsePayload {
  public actionIdentifier: string;
  public notification: PublicDelivery;
  public userText?: string;

  constructor(actionIdentifier: string, notification: PublicDelivery, userText?: string) {
    this.actionIdentifier = actionIdentifier;
    this.notification = notification;
    if (userText !== undefined) {
      this.userText = userText;
    }
  }
}

function resolvePushClickId(params: Record<string, Object>): string | null {
  const keys: string[] = [
    'messageId',
    'msgId',
    '_push_msgid',
    'ohos.extra.param.key.pushMessageId',
  ];
  for (let i = 0; i < keys.length; i++) {
    const val = params[keys[i]];
    if (typeof val === 'string' && (val as string).length > 0) {
      return val as string;
    }
  }
  if (params['pushData'] !== undefined || params['ohos.push.clickAction'] !== undefined) {
    return 'push:' + String(Date.now());
  }
  return null;
}

export class NotificationsEmitter extends Module {
  private last: NotificationResponsePayload | null = null;
  private pendingResponses: NotificationResponsePayload[] = [];

  private recordAndEmit(response: NotificationResponsePayload): void {
    this.last = response;
    if (this.appContext.observing.has('ExpoNotificationsEmitter:onDidReceiveNotificationResponse')) {
      this.sendEvent('onDidReceiveNotificationResponse', response);
    } else {
      if (this.pendingResponses.length >= MAX_PENDING_RESPONSES) {
        this.pendingResponses.shift();
      }
      this.pendingResponses.push(response);
    }
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoNotificationsEmitter');
      Events('onDidReceiveNotification', 'onDidReceiveNotificationResponse', 'onNotificationsDeleted');
      Function('getLastNotificationResponse', (): Object | null => {
        return this.last;
      });
      Function('clearLastNotificationResponse', (): null => {
        this.last = null;
        this.pendingResponses = [];
        // The JS API notifies existing subscribers after this synchronous call.
        return null;
      });
      OnStartObserving((eventName: string) => {
        setTimeout(() => drainExpoPush(this.appContext), 0);
        if (eventName === 'onDidReceiveNotificationResponse' && this.pendingResponses.length > 0) {
          setTimeout(() => {
            const queued = this.pendingResponses.splice(0);
            for (let i = 0; i < queued.length; i++) {
              this.sendEvent('onDidReceiveNotificationResponse', queued[i]);
            }
          }, 0);
        }
      });
      OnWant((want: Want) => {
        const params = want.parameters;
        if (params === undefined) {
          return;
        }
        const store = new NotificationStore(this.appContext);
        const localId = params['expoNotification'];
        if (typeof localId === 'string') {
          const posted = store.read('posted:' + (localId as string)) as Delivery | null;
          const scheduled = store.read('schedule:' + (localId as string)) as Notice | null;
          const notice = params['expoPosted'] === true ? posted?.request : (scheduled ?? posted?.request);
          if (notice !== undefined && notice !== null) {
            const delivery = new Delivery(notice);
            if (posted !== null && typeof posted.date === 'number') {
              delivery.date = posted.date;
            }
            const rawAction = params['expoActionIdentifier'];
            const actionIdentifier = (typeof rawAction === 'string' && (rawAction as string).length > 0)
              ? (rawAction as string)
              : DEFAULT_ACTION_IDENTIFIER;
            const rawUserText = params['expoUserText'];
            const userText = typeof rawUserText === 'string' ? (rawUserText as string) : undefined;
            this.recordAndEmit(
              new NotificationResponsePayload(
                actionIdentifier,
                store.toPublicDelivery(delivery),
                userText
              )
            );
          }
          return;
        }
        const pushId = resolvePushClickId(params);
        if (pushId !== null) {
          const content: Record<string, Object> = {
            'data': params,
          };
          const rawTitle = params['title'];
          if (typeof rawTitle === 'string') {
            content['title'] = rawTitle as string;
          }
          const rawBody = params['body'];
          if (typeof rawBody === 'string') {
            content['body'] = rawBody as string;
          }
          const trigger: Record<string, Object> = {
            'type': 'push',
            'payload': params,
          };
          const notice = new Notice(pushId, content, trigger);
          const delivery = new Delivery(notice);
          this.recordAndEmit(
            new NotificationResponsePayload(
              DEFAULT_ACTION_IDENTIFIER,
              store.toPublicDelivery(delivery)
            )
          );
        }
      });
    });
  }
}
