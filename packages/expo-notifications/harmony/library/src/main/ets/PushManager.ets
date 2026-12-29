import { UIAbility } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { util } from '@kit.ArkTS';
import { pushCommon, pushService } from '@kit.PushKit';
import {
  AsyncFunction,
  Events,
  ExpoError,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';
import { TaskStore } from '@expo-rnoh/expo-task-manager';
import { Delivery, Notice, NotificationStore } from './NotificationStore';

class TokenUpdate {
  public devicePushToken: string;

  constructor(token: string) {
    this.devicePushToken = token;
  }
}

class PushTrigger {
  public type: string = 'push';
  public payload: Record<string, Object>;

  constructor(payload: Record<string, Object>) {
    this.payload = payload;
  }
}

class PushSession {
  public context?: ExpoModuleContext;
  public enabled: boolean = false;
  public received: Delivery[] = [];
  public pendingToken?: string;
  public error?: ExpoError;

  public receive(payload: pushCommon.PushPayload): void {
    if (!this.enabled) {
      return;
    }
    let fields: Record<string, Object> = {};
    try {
      const decoded = JSON.parse(payload.data) as Record<string, Object>;
      if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
        fields = decoded;
      } else {
        fields['data'] = payload.data;
      }
    } catch (_error) {
      fields['data'] = payload.data;
    }
    const content: Record<string, Object> = {};
    const nested = fields['notification'] as Record<string, Object> | undefined;
    const nestedTitle = nested !== undefined && typeof nested === 'object' && !Array.isArray(nested)
      ? nested['title']
      : undefined;
    const nestedBody = nested !== undefined && typeof nested === 'object' && !Array.isArray(nested)
      ? nested['body']
      : undefined;
    if (typeof nestedTitle === 'string') {
      content['title'] = nestedTitle as string;
    } else if (typeof fields['title'] === 'string') {
      content['title'] = fields['title'] as string;
    } else {
      content['title'] = '';
    }
    if (typeof nestedBody === 'string') {
      content['body'] = nestedBody as string;
    } else if (typeof fields['body'] === 'string') {
      content['body'] = fields['body'] as string;
    } else {
      content['body'] = '';
    }
    content['data'] = fields['data'] ?? fields;
    const id = typeof fields['messageId'] === 'string'
      ? (fields['messageId'] as string)
      : util.generateRandomUUID(true);
    const delivery = new Delivery(new Notice(id, content, new PushTrigger(fields)));
    if (this.received.length >= 32) {
      this.received.shift();
      const emptyDropPayload: Record<string, Object> = {};
      this.context?.sendModuleEvent('ExpoNotificationsEmitter', 'onNotificationsDeleted', emptyDropPayload);
    }
    this.received.push(delivery);
    this.drain();
  }

  public drain(): void {
    const ctx = this.context;
    if (!ctx) {
      return;
    }
    if (this.pendingToken && ctx.observing.has('ExpoPushTokenManager:onDevicePushToken')) {
      ctx.sendModuleEvent('ExpoPushTokenManager', 'onDevicePushToken', new TokenUpdate(this.pendingToken));
      this.pendingToken = undefined;
    }
    const emitter = ctx.observing.has('ExpoNotificationsEmitter:onDidReceiveNotification');
    const handler = ctx.observing.has('ExpoNotificationsHandlerModule:onHandleNotification');
    const manager = ctx.observing.has('ExpoTaskManager:Expo.taskManagerTaskRegistered');
    if (!emitter && !handler && !manager) {
      return;
    }
    const taskStore = new TaskStore(ctx);
    const tasks = taskStore.list().filter((task) => task.taskType === 'remoteNotification');
    if (!emitter && !handler && !tasks.length) {
      return;
    }
    const notificationStore = new NotificationStore(ctx);
    for (const delivery of this.received.splice(0)) {
      const publicDelivery = notificationStore.toPublicDelivery(delivery);
      if (ctx.appState === 'active' && handler) {
        notificationStore.deliver(delivery.request).catch((_err: Error) => {
          console.warn('Could not route foreground push notification to handler');
        });
      } else if (emitter) {
        ctx.sendModuleEvent('ExpoNotificationsEmitter', 'onDidReceiveNotification', publicDelivery);
      }
      for (const task of tasks) {
        const data: Record<string, Object> = {
          'data': delivery.request.content['data'],
          'notification': publicDelivery
        };
        taskStore.dispatch(task.taskName, data);
      }
    }
  }
}

const sessions: WeakMap<Object, PushSession> = new WeakMap();
function session(abilityContext: Object): PushSession {
  const current = sessions.get(abilityContext);
  if (current) {
    return current;
  }
  const state = new PushSession();
  sessions.set(abilityContext, state);
  return state;
}

function pushError(error: Error): ExpoError {
  const code = (error as BusinessError).code;
  if (code === 1000900010 || code === 1000900012 || code === 1000900013) {
    return new ExpoError('ERR_PUSH_NOT_CONFIGURED', 'Check Push Kit entitlement, region, app ID and signing configuration (' + code + ')');
  }
  if (code === 801 || code === 1000900014) {
    return new ExpoError('ERR_PUSH_UNAVAILABLE', 'Push Kit is unavailable on this device');
  }
  if (code === 1000900011) {
    return new ExpoError('ERR_PUSH_NETWORK', 'Push Kit cannot connect while offline');
  }
  return new ExpoError('ERR_PUSH_SERVICE', 'Push Kit operation failed (' + String(code) + ')');
}

// Called by the signed host only when it has explicitly enabled Push Kit.
export function installExpoPush(ability: UIAbility): () => void {
  const state = session(ability.context);
  state.enabled = true;
  state.error = undefined;
  const token = (value: string): void => {
    if (!state.enabled || !value) {
      return;
    }
    state.pendingToken = value;
    state.drain();
  };
  const message = (payload: pushCommon.PushPayload): void => state.receive(payload);
  let watching = false;
  if (!canIUse('SystemCapability.Push.PushService')) {
    state.error = new ExpoError('ERR_PUSH_UNAVAILABLE', 'Push Kit is not available');
  } else {
    try {
      pushService.on('tokenUpdate', ability, token);
      watching = true;
    } catch (tokenErr) {
      const code = (tokenErr as BusinessError).code;
      if (code === 801) {
        console.warn('Push Kit tokenUpdate is not supported on this device/API level');
      } else if (code !== 1000900001 && code !== 1000900005) {
        state.error = pushError(tokenErr as Error);
      }
    }
    try {
      pushService.receiveMessage('DEFAULT', ability, message);
      pushService.receiveMessage('BACKGROUND', ability, message);
    } catch (msgErr) {
      const code = (msgErr as BusinessError).code;
      if (code !== 1000900005) {
        state.error = pushError(msgErr as Error);
      }
    }
  }
  return (): void => {
    state.enabled = false;
    state.pendingToken = undefined;
    state.received.splice(0);
    sessions.delete(ability.context);
    if (watching) {
      try {
        pushService.off('tokenUpdate', token);
      } catch (_error) {
        console.warn('Could not remove Push Kit token listener');
      }
    }
  };
}

export function drainExpoPush(context: ExpoModuleContext): void {
  session(context.ability).drain();
}

export class PushManager extends Module {
  private state: PushSession;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.state = session(context.ability);
    this.state.context = context;
    setTimeout(() => this.state.drain(), 0);
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoPushTokenManager');
      Events('onDevicePushToken');
      AsyncFunction('getDevicePushTokenAsync', async (): Promise<string> => {
        this.check();
        let value: string;
        try {
          value = await pushService.getToken();
        } catch (error) {
          throw pushError(error as Error);
        }
        if (!value) {
          throw new ExpoError('ERR_PUSH_NOT_CONFIGURED', 'Push Kit returned no token');
        }
        return value;
      });
      AsyncFunction('unregisterForNotificationsAsync', async (): Promise<null> => {
        this.check();
        try {
          await pushService.deleteToken();
        } catch (error) {
          throw pushError(error as Error);
        }
        this.state.pendingToken = undefined;
        return null;
      });
      OnStartObserving('onDevicePushToken', () => {
        setTimeout(() => this.state.drain(), 0);
      });
      OnStopObserving('onDevicePushToken', () => {});
      OnDestroy(() => {
        if (this.state.context === this.appContext) {
          this.state.context = undefined;
        }
      });
    });
  }

  private check(): void {
    if (!this.state.enabled) {
      throw new ExpoError('ERR_PUSH_NOT_CONFIGURED', 'Enable harmony.pushKitEnabled and configure Push Kit for this host');
    }
    if (this.state.error) {
      throw this.state.error;
    }
  }
}
