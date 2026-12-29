import { BusinessError, batteryInfo, commonEventManager, power } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Constant,
  Events,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
  OnDestroy,
  OnStartObserving,
  OnStopObserving,
} from '@expo-rnoh/expo-modules-core';

const BATTERY_LEVEL_EVENT: string = 'Expo.batteryLevelDidChange';
const BATTERY_STATE_EVENT: string = 'Expo.batteryStateDidChange';
const POWER_MODE_EVENT: string = 'Expo.powerModeDidChange';

const MODE_CUSTOM_POWER_SAVE: number = 650;
const FALLBACK_POLL_INTERVAL_MS: number = 2000;

enum BatteryState {
  UNKNOWN = 0,
  UNPLUGGED = 1,
  CHARGING = 2,
  FULL = 3,
  NOT_CHARGING = 4,
}

function isBatterySupported(): boolean {
  try {
    if (batteryInfo.isBatteryPresent) {
      return true;
    }
    const percent = batteryInfo.batterySOC;
    return percent >= 0 && percent <= 100;
  } catch {
    return false;
  }
}

function readBatteryLevel(): number {
  try {
    const percent = batteryInfo.batterySOC;
    return percent >= 0 && percent <= 100 ? percent / 100 : -1;
  } catch {
    return -1;
  }
}

function hasBatteryPresent(): boolean {
  try {
    if (batteryInfo.isBatteryPresent) {
      return true;
    }
    const percent = batteryInfo.batterySOC;
    return percent >= 0 && percent <= 100;
  } catch {
    return false;
  }
}

function readBatteryState(): number {
  try {
    switch (batteryInfo.chargingStatus) {
      case batteryInfo.BatteryChargeState.FULL:
        return BatteryState.FULL;
      case batteryInfo.BatteryChargeState.ENABLE:
        return BatteryState.CHARGING;
      case batteryInfo.BatteryChargeState.DISABLE:
        return batteryInfo.pluggedType === batteryInfo.BatteryPluggedType.NONE
          ? BatteryState.UNPLUGGED
          : BatteryState.NOT_CHARGING;
      case batteryInfo.BatteryChargeState.NONE:
      default:
        if (batteryInfo.pluggedType !== batteryInfo.BatteryPluggedType.NONE) {
          return BatteryState.UNKNOWN;
        }
        return hasBatteryPresent() ? BatteryState.UNPLUGGED : BatteryState.UNKNOWN;
    }
  } catch {
    return BatteryState.UNKNOWN;
  }
}

function readLowPowerMode(): boolean {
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
  public batteryLevel: number = -1;

  constructor(batteryLevel: number) {
    this.batteryLevel = batteryLevel;
  }
}

class StateEvent {
  public batteryState: number = BatteryState.UNKNOWN;

  constructor(batteryState: number) {
    this.batteryState = batteryState;
  }
}

class PowerEvent {
  public lowPowerMode: boolean = false;

  constructor(lowPowerMode: boolean) {
    this.lowPowerMode = lowPowerMode;
  }
}

export class BatteryModule extends Module {
  private events: Set<string> = new Set();
  private lastLevel: number | null = null;
  private lastState: number | null = null;
  private lastLowPowerMode: boolean | null = null;
  private fallbackTimer: number = -1;
  private subscriber: commonEventManager.CommonEventSubscriber | null = null;
  private isSubscribing: boolean = false;
  private pendingUnsubscribe: boolean = false;
  private isBackground: boolean = false;
  private destroyed: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBattery');
      Constant('isSupported', (): boolean => {
        return isBatterySupported();
      });
      Events(
        BATTERY_LEVEL_EVENT,
        BATTERY_STATE_EVENT,
        POWER_MODE_EVENT
      );
      AsyncFunction('getBatteryLevelAsync', async (): Promise<number> => {
        return readBatteryLevel();
      });
      AsyncFunction('getBatteryStateAsync', async (): Promise<number> => {
        return readBatteryState();
      });
      AsyncFunction('isLowPowerModeEnabledAsync', async (): Promise<boolean> => {
        return readLowPowerMode();
      });
      OnStartObserving((event: string): void => {
        if (this.destroyed) {
          return;
        }
        this.recordBaseline(event);
        this.events.add(event);
        this.pendingUnsubscribe = false;
        this.startCommonEventSubscriber();
      });
      OnStopObserving((event: string): void => {
        this.events.delete(event);
        this.clearBaseline(event);
        if (this.events.size === 0) {
          this.stopFallbackTimer();
          this.stopCommonEventSubscriber();
        }
      });
      OnAppEntersBackground((): void => {
        this.isBackground = true;
        this.stopFallbackTimer();
      });
      OnAppEntersForeground((): void => {
        this.isBackground = false;
        if (!this.destroyed && this.events.size > 0) {
          this.sampleAll();
          if (this.subscriber === null && !this.isSubscribing) {
            this.startCommonEventSubscriber();
          }
        }
      });
      OnDestroy((): void => {
        this.destroyed = true;
        this.events.clear();
        this.lastLevel = null;
        this.lastState = null;
        this.lastLowPowerMode = null;
        this.stopFallbackTimer();
        this.stopCommonEventSubscriber();
      });
    });
  }

  private recordBaseline(event: string): void {
    switch (event) {
      case BATTERY_LEVEL_EVENT:
        this.lastLevel = readBatteryLevel();
        break;
      case BATTERY_STATE_EVENT:
        this.lastState = readBatteryState();
        break;
      case POWER_MODE_EVENT:
        this.lastLowPowerMode = readLowPowerMode();
        break;
      default:
        break;
    }
  }

  private clearBaseline(event: string): void {
    switch (event) {
      case BATTERY_LEVEL_EVENT:
        this.lastLevel = null;
        break;
      case BATTERY_STATE_EVENT:
        this.lastState = null;
        break;
      case POWER_MODE_EVENT:
        this.lastLowPowerMode = null;
        break;
      default:
        break;
    }
  }

  private sample(event: string): void {
    switch (event) {
      case BATTERY_LEVEL_EVENT: {
        const nextLevel = readBatteryLevel();
        if (this.lastLevel !== null && this.lastLevel !== nextLevel) {
          this.sendEvent(BATTERY_LEVEL_EVENT, new LevelEvent(nextLevel));
        }
        this.lastLevel = nextLevel;
        break;
      }
      case BATTERY_STATE_EVENT: {
        const nextState = readBatteryState();
        if (this.lastState !== null && this.lastState !== nextState) {
          this.sendEvent(BATTERY_STATE_EVENT, new StateEvent(nextState));
        }
        this.lastState = nextState;
        break;
      }
      case POWER_MODE_EVENT: {
        const nextLowPowerMode = readLowPowerMode();
        if (this.lastLowPowerMode !== null && this.lastLowPowerMode !== nextLowPowerMode) {
          this.sendEvent(POWER_MODE_EVENT, new PowerEvent(nextLowPowerMode));
        }
        this.lastLowPowerMode = nextLowPowerMode;
        break;
      }
      default:
        break;
    }
  }

  private sampleAll(): void {
    this.events.forEach((key: string) => this.sample(key));
  }

  private startFallbackTimer(): void {
    if (this.fallbackTimer !== -1 || this.destroyed || this.isBackground || this.events.size === 0) {
      return;
    }
    this.fallbackTimer = setInterval((): void => {
      this.sampleAll();
    }, FALLBACK_POLL_INTERVAL_MS);
  }

  private stopFallbackTimer(): void {
    if (this.fallbackTimer !== -1) {
      clearInterval(this.fallbackTimer);
      this.fallbackTimer = -1;
    }
  }

  private startCommonEventSubscriber(): void {
    if (this.subscriber !== null) {
      this.pendingUnsubscribe = false;
      return;
    }
    const subscribeInfo: commonEventManager.CommonEventSubscribeInfo = {
      events: [
        commonEventManager.Support.COMMON_EVENT_BATTERY_CHANGED,
        commonEventManager.Support.COMMON_EVENT_CHARGING,
        commonEventManager.Support.COMMON_EVENT_DISCHARGING,
        commonEventManager.Support.COMMON_EVENT_POWER_CONNECTED,
        commonEventManager.Support.COMMON_EVENT_POWER_DISCONNECTED,
        commonEventManager.Support.COMMON_EVENT_POWER_SAVE_MODE_CHANGED,
      ],
    };
    try {
      const sub = commonEventManager.createSubscriberSync(subscribeInfo);
      this.subscriber = sub;
      this.isSubscribing = true;
      this.pendingUnsubscribe = false;
      commonEventManager.subscribeToEvent(sub, (_data: commonEventManager.CommonEventData): void => {
        if (this.destroyed || this.subscriber !== sub || this.events.size === 0) {
          return;
        }
        this.sampleAll();
      }).then((): void => {
        if (this.subscriber !== sub) {
          this.unsubscribeHandle(sub);
          return;
        }
        this.isSubscribing = false;
        if (this.destroyed || this.pendingUnsubscribe || this.events.size === 0) {
          this.pendingUnsubscribe = false;
          this.subscriber = null;
          this.unsubscribeHandle(sub);
          return;
        }
        this.stopFallbackTimer();
        this.sampleAll();
      }).catch((_error: BusinessError): void => {
        if (this.subscriber === sub) {
          this.subscriber = null;
          this.isSubscribing = false;
          this.pendingUnsubscribe = false;
        }
        if (!this.destroyed && this.events.size > 0 && !this.isBackground) {
          this.startFallbackTimer();
        }
      });
    } catch {
      this.subscriber = null;
      this.isSubscribing = false;
      this.pendingUnsubscribe = false;
      if (!this.destroyed && this.events.size > 0 && !this.isBackground) {
        this.startFallbackTimer();
      }
    }
  }

  private unsubscribeHandle(sub: commonEventManager.CommonEventSubscriber): void {
    try {
      commonEventManager.unsubscribe(sub);
    } catch {
      // Ignore unsubscribe failures during teardown.
    }
  }

  private stopCommonEventSubscriber(): void {
    if (this.subscriber === null) {
      this.pendingUnsubscribe = false;
      return;
    }
    if (this.isSubscribing) {
      this.pendingUnsubscribe = true;
      return;
    }
    const sub = this.subscriber;
    this.subscriber = null;
    this.pendingUnsubscribe = false;
    this.unsubscribeHandle(sub);
  }
}
