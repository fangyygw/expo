import { BusinessError, batteryInfo, commonEventManager, power } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Constant,
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

const MODE_CUSTOM_POWER_SAVE: number = 650;

function level(): number {
  try {
    const percent = batteryInfo.batterySOC;
    return percent >= 0 && percent <= 100 ? percent / 100 : -1;
  } catch {
    return -1;
  }
}

function state(): number {
  try {
    switch (batteryInfo.chargingStatus) {
      case batteryInfo.BatteryChargeState.FULL:
        return 3;
      case batteryInfo.BatteryChargeState.ENABLE:
        return 2;
      case batteryInfo.BatteryChargeState.DISABLE:
        return batteryInfo.pluggedType === batteryInfo.BatteryPluggedType.NONE ? 1 : 4;
      default:
        return batteryInfo.pluggedType === batteryInfo.BatteryPluggedType.NONE ? 1 : 0;
    }
  } catch {
    return 0;
  }
}

function saving(): boolean {
  try {
    const mode: number = power.getPowerMode();
    return mode === power.DevicePowerMode.MODE_POWER_SAVE
      || mode === power.DevicePowerMode.MODE_EXTREME_POWER_SAVE
      || mode === MODE_CUSTOM_POWER_SAVE;
  } catch {
    return false;
  }
}

class LevelEvent {
  public batteryLevel: number = level();
}

class StateEvent {
  public batteryState: number = state();
}

class PowerEvent {
  public lowPowerMode: boolean = saving();
}

export class BatteryModule extends Module {
  private events: Set<string> = new Set();
  private last: Map<string, string> = new Map();
  private timer: number = -1;
  private subscriber: commonEventManager.CommonEventSubscriber | null = null;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBattery');
      Constant('isSupported', (): boolean => {
        return true;
      });
      Events(
        'Expo.batteryLevelDidChange',
        'Expo.batteryStateDidChange',
        'Expo.powerModeDidChange'
      );
      AsyncFunction('getBatteryLevelAsync', async (): Promise<number> => {
        return level();
      });
      AsyncFunction('getBatteryStateAsync', async (): Promise<number> => {
        return state();
      });
      AsyncFunction('isLowPowerModeEnabledAsync', async (): Promise<boolean> => {
        return saving();
      });
      OnStartObserving((event: string): void => {
        this.sample(event);
        this.events.add(event);
        this.startCommonEventSubscriber();
        if (this.timer === -1) {
          this.timer = setInterval(() => {
            this.sampleAll();
          }, 2000);
        }
      });
      OnStopObserving((event: string): void => {
        this.events.delete(event);
        this.last.delete(event);
        if (this.events.size === 0) {
          this.unsubscribe();
        }
      });
      OnDestroy((): void => {
        this.unsubscribe();
      });
    });
  }

  private sample(event: string): void {
    let payload: Object;
    switch (event) {
      case 'Expo.batteryLevelDidChange':
        payload = new LevelEvent();
        break;
      case 'Expo.batteryStateDidChange':
        payload = new StateEvent();
        break;
      case 'Expo.powerModeDidChange':
        payload = new PowerEvent();
        break;
      default:
        return;
    }
    const value = JSON.stringify(payload);
    if (this.last.has(event) && this.last.get(event) !== value) {
      this.sendEvent(event, payload);
    }
    this.last.set(event, value);
  }

  private sampleAll(): void {
    this.events.forEach((key: string) => this.sample(key));
  }

  private startCommonEventSubscriber(): void {
    if (this.subscriber !== null) {
      return;
    }
    const subscribeInfo: commonEventManager.CommonEventSubscribeInfo = {
      events: [
        commonEventManager.Support.COMMON_EVENT_BATTERY_CHANGED,
        commonEventManager.Support.COMMON_EVENT_CHARGING,
        commonEventManager.Support.COMMON_EVENT_DISCHARGING,
        commonEventManager.Support.COMMON_EVENT_POWER_SAVE_MODE_CHANGED,
      ],
    };
    try {
      const sub = commonEventManager.createSubscriberSync(subscribeInfo);
      this.subscriber = sub;
      commonEventManager.subscribe(sub, (err: BusinessError | null) => {
        if (err || this.subscriber !== sub) {
          return;
        }
        this.sampleAll();
      });
    } catch {
      // Fallback polling timer remains active if common event subscription is unavailable.
      this.subscriber = null;
    }
  }

  private stopCommonEventSubscriber(): void {
    if (this.subscriber !== null) {
      const sub = this.subscriber;
      this.subscriber = null;
      try {
        commonEventManager.unsubscribe(sub);
      } catch {
        // Ignore unsubscribe failures during teardown.
      }
    }
  }

  private unsubscribe(): void {
    if (this.timer !== -1) {
      clearInterval(this.timer);
      this.timer = -1;
    }
    this.stopCommonEventSubscriber();
    this.events.clear();
    this.last.clear();
  }
}
