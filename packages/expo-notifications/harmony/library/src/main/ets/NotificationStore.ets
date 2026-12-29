import { util } from '@kit.ArkTS';
import { wantAgent } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import { notificationManager as notifications } from '@kit.NotificationKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export interface NotificationBehavior {
  shouldShowBanner?: boolean;
  shouldShowList?: boolean;
  shouldShowAlert?: boolean;
  shouldPlaySound?: boolean;
  shouldSetBadge?: boolean;
  priority?: string;
}

export class Notice {
  public identifier: string;
  public content: Record<string, Object>;
  public trigger: Object | null;
  public systemId: number = 0;
  public reminderId: number = -1;
  public due: number = 0;

  constructor(identifier: string, content: Record<string, Object>, trigger: Object | null) {
    this.identifier = identifier;
    this.content = content;
    this.trigger = trigger;
  }
}

export class Delivery {
  public date: number = Date.now();
  public request: Notice;

  constructor(request: Notice) {
    this.request = request;
  }
}

export class PublicNoticeContent {
  public title: string | null = null;
  public subtitle: string | null = null;
  public body: string | null = null;
  public data: Object;
  public sound: string | null = null;
  public categoryIdentifier: string | null = null;
  public badge: number | null = null;

  constructor(raw: Record<string, Object>) {
    const titleVal = raw['title'];
    const subtitleVal = raw['subtitle'];
    const bodyVal = raw['body'];
    const dataVal = raw['data'];
    const soundVal = raw['sound'];
    const categoryVal = raw['categoryIdentifier'];
    const badgeVal = raw['badge'];
    this.title = typeof titleVal === 'string' ? (titleVal as string) : null;
    this.subtitle = typeof subtitleVal === 'string' ? (subtitleVal as string) : null;
    this.body = typeof bodyVal === 'string' ? (bodyVal as string) : null;
    if (dataVal !== undefined && dataVal !== null) {
      this.data = dataVal;
    } else {
      const emptyData: Record<string, Object> = {};
      this.data = emptyData;
    }
    this.sound = typeof soundVal === 'string' ? (soundVal as string) : null;
    this.categoryIdentifier = typeof categoryVal === 'string' ? (categoryVal as string) : null;
    this.badge = typeof badgeVal === 'number' && Number.isFinite(badgeVal as number) ? (badgeVal as number) : null;
  }
}

export class PublicNotice {
  public identifier: string;
  public content: PublicNoticeContent;
  public trigger: Object | null;

  constructor(identifier: string, content: PublicNoticeContent, trigger: Object | null) {
    this.identifier = identifier;
    this.content = content;
    this.trigger = trigger;
  }
}

export class PublicDelivery {
  public date: number;
  public request: PublicNotice;

  constructor(date: number, request: PublicNotice) {
    this.date = date;
    this.request = request;
  }
}

export class HandlingRecord {
  public token: string;
  public item: Notice;

  constructor(token: string, item: Notice) {
    this.token = token;
    this.item = item;
  }
}

class HandlingPayload {
  public id: string;
  public notification: PublicDelivery;

  constructor(id: string, notification: PublicDelivery) {
    this.id = id;
    this.notification = notification;
  }
}

export function nonEmptyText(value: Object | undefined, fallback: string): string {
  if (typeof value === 'string' && (value as string).length > 0) {
    return value as string;
  }
  return fallback;
}

export function slotTypeFor(
  importance: number | undefined,
  shouldShowBanner: boolean,
  shouldPlaySound: boolean
): notifications.SlotType {
  if (importance !== undefined) {
    if (importance === 0 || importance === 2 || importance === 3) {
      return notifications.SlotType.OTHER_TYPES;
    }
    if (importance === 4) {
      return notifications.SlotType.CONTENT_INFORMATION;
    }
    if (importance === 5 || importance === 1) {
      return (shouldShowBanner || shouldPlaySound)
        ? notifications.SlotType.SERVICE_INFORMATION
        : notifications.SlotType.CONTENT_INFORMATION;
    }
    if (importance >= 6) {
      return notifications.SlotType.SOCIAL_COMMUNICATION;
    }
  }
  return (shouldShowBanner || shouldPlaySound)
    ? notifications.SlotType.SOCIAL_COMMUNICATION
    : notifications.SlotType.CONTENT_INFORMATION;
}

const handlingTimersByAbility: WeakMap<Object, Map<string, number>> = new WeakMap();

function getTimerMap(ability: Object): Map<string, number> {
  const existing = handlingTimersByAbility.get(ability);
  if (existing !== undefined) {
    return existing;
  }
  const created: Map<string, number> = new Map();
  handlingTimersByAbility.set(ability, created);
  return created;
}

export class NotificationStore {
  public prefs: preferences.Preferences;
  private context: ExpoModuleContext;

  constructor(context: ExpoModuleContext) {
    this.context = context;
    this.prefs = preferences.getPreferencesSync(context.ability, { name: 'expo-notifications' });
  }

  public read(key: string): Object | null {
    return JSON.parse(this.prefs.getSync(key, 'null') as string) as Object | null;
  }

  public save(key: string, data: Object | null): void {
    if (data === null) {
      this.prefs.deleteSync(key);
    } else {
      this.prefs.putSync(key, JSON.stringify(data));
    }
    this.prefs.flush().catch((error: Error) => console.warn(error.message));
  }

  public keys(prefix: string): string[] {
    const result: string[] = [];
    const values = this.prefs.getAllSync() as Record<string, string>;
    Object.keys(values).forEach((key: string) => {
      if (key.startsWith(prefix)) {
        result.push(key);
      }
    });
    return result;
  }

  public all(prefix: string): Object[] {
    const result: Object[] = [];
    const values = this.prefs.getAllSync() as Record<string, string>;
    Object.keys(values).forEach((key: string) => {
      if (key.startsWith(prefix)) {
        result.push(JSON.parse(values[key]) as Object);
      }
    });
    return result;
  }

  public nextId(): number {
    const value = 1 + (this.prefs.getSync('sequence', 1000) as number);
    this.prefs.putSync('sequence', value);
    return value;
  }

  public setHandlingTimer(id: string, timer: number): void {
    this.clearHandlingTimer(id);
    getTimerMap(this.context.ability).set(id, timer);
  }

  public clearHandlingTimer(id: string): void {
    const map = getTimerMap(this.context.ability);
    const timer = map.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      map.delete(id);
    }
  }

  public clearAllHandlingTimers(): void {
    const map = getTimerMap(this.context.ability);
    map.forEach((timer: number) => {
      clearTimeout(timer);
    });
    map.clear();
  }

  public toPublicNotice(item: Notice): PublicNotice {
    return new PublicNotice(item.identifier, new PublicNoticeContent(item.content), item.trigger);
  }

  public toPublicDelivery(delivery: Delivery): PublicDelivery {
    return new PublicDelivery(delivery.date, this.toPublicNotice(delivery.request));
  }

  private resolveChannelId(item: Notice): string | null {
    if (item.trigger !== null && typeof item.trigger === 'object') {
      const triggerObj = item.trigger as Record<string, Object>;
      const fromTrigger = triggerObj['channelId'];
      if (typeof fromTrigger === 'string' && (fromTrigger as string).length > 0) {
        return fromTrigger as string;
      }
    }
    const fromContent = item.content['channelId'];
    if (typeof fromContent === 'string' && (fromContent as string).length > 0) {
      return fromContent as string;
    }
    return null;
  }

  public resolveChannelConfig(item: Notice): Record<string, Object> | null {
    const channelId = this.resolveChannelId(item);
    if (channelId === null) {
      return null;
    }
    return this.read('Channel:' + channelId) as Record<string, Object> | null;
  }

  public slotTypeForItem(
    item: Notice,
    shouldShowBanner: boolean,
    shouldPlaySound: boolean
  ): notifications.SlotType {
    const channel = this.resolveChannelConfig(item);
    let importance: number | undefined = undefined;
    if (channel !== null) {
      const rawImp = channel['importance'];
      if (typeof rawImp === 'number' && Number.isFinite(rawImp as number)) {
        importance = rawImp as number;
      }
    }
    return slotTypeFor(importance, shouldShowBanner, shouldPlaySound);
  }

  public async applySilentBadge(item: Notice): Promise<void> {
    const rawBadge = item.content['badge'];
    if (typeof rawBadge !== 'number' || !Number.isFinite(rawBadge as number)) {
      return;
    }
    const badge = Math.max(0, Math.floor(rawBadge as number));
    try {
      await notifications.setBadgeNumber(badge);
      this.save('badge', badge);
    } catch (_err) {
      // Ignore badge update failure on unsupported devices.
    }
  }

  private async buildActionButtons(item: Notice): Promise<notifications.NotificationActionButton[]> {
    const rawCat = item.content['categoryIdentifier'];
    if (typeof rawCat !== 'string' || (rawCat as string).length === 0) {
      return [];
    }
    const category = this.read('Category:' + (rawCat as string)) as Record<string, Object> | null;
    if (category === null) {
      return [];
    }
    const rawActions = category['actions'];
    if (!Array.isArray(rawActions)) {
      return [];
    }
    const actions = rawActions as Object[];
    const buttons: notifications.NotificationActionButton[] = [];
    for (let i = 0; i < actions.length && buttons.length < 2; i++) {
      const action = actions[i] as Record<string, Object>;
      if (action === null || typeof action !== 'object') {
        continue;
      }
      const actionId = action['identifier'];
      const buttonTitle = action['buttonTitle'];
      if (
        typeof actionId !== 'string' ||
        (actionId as string).length === 0 ||
        typeof buttonTitle !== 'string' ||
        (buttonTitle as string).length === 0
      ) {
        continue;
      }
      const params: Record<string, Object> = {
        'expoNotification': item.identifier,
        'expoPosted': true,
        'expoActionIdentifier': actionId as string,
      };
      const actionAgent = await wantAgent.getWantAgent({
        wants: [{
          bundleName: this.context.ability.applicationInfo.name,
          abilityName: this.context.ability.abilityInfo.name,
          parameters: params,
        }],
        actionType: wantAgent.OperationType.START_ABILITY,
        requestCode: item.systemId * 10 + i + 1,
        actionFlags: [wantAgent.WantAgentFlags.UPDATE_PRESENT_FLAG],
      });
      const button: notifications.NotificationActionButton = {
        title: buttonTitle as string,
        wantAgent: actionAgent,
      };
      const textInput = action['textInput'];
      if (textInput !== undefined && textInput !== null) {
        const userInput: notifications.NotificationUserInput = {
          inputKey: 'expoUserText',
        };
        button.userInput = userInput;
      }
      buttons.push(button);
    }
    return buttons;
  }

  public async publish(item: Notice, behavior?: NotificationBehavior): Promise<void> {
    const old = this.read('posted:' + item.identifier) as Delivery | null;
    if (old !== null) {
      item.systemId = old.request.systemId;
    } else if (item.systemId === 0) {
      item.systemId = this.nextId();
    }
    const shouldShowBanner = behavior !== undefined
      ? (behavior.shouldShowBanner === true || behavior.shouldShowAlert === true)
      : true;
    const shouldPlaySound = behavior !== undefined
      ? behavior.shouldPlaySound !== false
      : true;
    const shouldSetBadge = behavior !== undefined
      ? behavior.shouldSetBadge === true
      : (typeof item.content['badge'] === 'number');

    const slotType = this.slotTypeForItem(item, shouldShowBanner, shouldPlaySound);
    try {
      await notifications.addSlot(slotType);
    } catch (_err) {
      // Slot may already exist or not be modifiable.
    }

    const clickParams: Record<string, Object> = {
      'expoNotification': item.identifier,
      'expoPosted': true,
    };
    const click = await wantAgent.getWantAgent({
      wants: [{
        bundleName: this.context.ability.applicationInfo.name,
        abilityName: this.context.ability.abilityInfo.name,
        parameters: clickParams,
      }],
      actionType: wantAgent.OperationType.START_ABILITY,
      requestCode: item.systemId,
      actionFlags: [wantAgent.WantAgentFlags.UPDATE_PRESENT_FLAG],
    });

    const normal: notifications.NotificationBasicContent = {
      title: nonEmptyText(item.content['title'], ' '),
      text: nonEmptyText(item.content['body'], ' '),
    };
    const subtitleVal = item.content['subtitle'];
    if (typeof subtitleVal === 'string' && (subtitleVal as string).length > 0) {
      normal.additionalText = subtitleVal as string;
    }

    const request: notifications.NotificationRequest = {
      id: item.systemId,
      notificationSlotType: slotType,
      wantAgent: click,
      tapDismissed: item.content['autoDismiss'] !== false,
      content: {
        notificationContentType: notifications.ContentType.NOTIFICATION_CONTENT_BASIC_TEXT,
        normal: normal,
      },
    };
    if (item.content['sticky'] === true) {
      request.isOngoing = true;
    }
    if (shouldPlaySound) {
      const contentSound = item.content['sound'];
      const channelId = this.resolveChannelId(item);
      const channelSound = channelId !== null ? (this.read('ChannelSound:' + channelId) as string | null) : null;
      const customSound = (typeof contentSound === 'string' && (contentSound as string).length > 0 && contentSound !== 'default')
        ? (contentSound as string)
        : channelSound;
      if (customSound !== null && customSound.length > 0) {
        request.sound = customSound;
      }
    }
    if (shouldSetBadge) {
      const rawBadge = item.content['badge'];
      if (typeof rawBadge === 'number' && Number.isFinite(rawBadge as number)) {
        const badge = Math.max(0, Math.floor(rawBadge as number));
        if (badge > 0) {
          request.badgeNumber = badge;
        }
        try {
          await notifications.setBadgeNumber(badge);
          this.save('badge', badge);
        } catch (_err) {
          // Ignore badge failure on unsupported devices.
        }
      }
    }
    try {
      const actionButtons = await this.buildActionButtons(item);
      if (actionButtons.length > 0) {
        request.actionButtons = actionButtons;
      }
    } catch (_err) {
      // Do not fail publishing if optional category buttons cannot be constructed.
    }

    await notifications.publish(request);
    this.save('posted:' + item.identifier, new Delivery(item));
  }

  public async deliver(item: Notice): Promise<void> {
    const delivery = new Delivery(item);
    const publicDelivery = this.toPublicDelivery(delivery);
    this.context.sendModuleEvent('ExpoNotificationsEmitter', 'onDidReceiveNotification', publicDelivery);
    if (this.context.observing.has('ExpoNotificationsHandlerModule:onHandleNotification')) {
      const token = util.generateRandomUUID(true);
      const key = 'handling:' + item.identifier;
      this.clearHandlingTimer(item.identifier);
      this.save(key, new HandlingRecord(token, item));
      const handling = new HandlingPayload(item.identifier, publicDelivery);
      this.context.sendModuleEvent('ExpoNotificationsHandlerModule', 'onHandleNotification', handling);
      const timer = setTimeout(() => {
        const current = this.read(key) as HandlingRecord | null;
        if (current !== null && current.token === token) {
          this.save(key, null);
          this.clearHandlingTimer(item.identifier);
          this.context.sendModuleEvent('ExpoNotificationsHandlerModule', 'onHandleNotificationTimeout', handling);
        }
      }, 3000);
      this.setHandlingTimer(item.identifier, timer);
    } else if (this.context.appState !== 'active') {
      await this.publish(item);
    }
  }
}
