import { batteryInfo, power } from '@kit.BasicServicesKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

function level(): number {
  const percent = batteryInfo.batterySOC;
  return percent >= 0 && percent <= 100 ? percent / 100 : -1;
}

function state(): number {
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
}

function saving(): boolean {
  const mode = power.getPowerMode();
  return mode === power.DevicePowerMode.MODE_POWER_SAVE || mode === power.DevicePowerMode.MODE_EXTREME_POWER_SAVE;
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

export class BatteryModule extends ExpoModule {
  public name: string = 'ExpoBattery';
  private events: Set<string> = new Set();
  private last: Map<string, string> = new Map();
  private timer: number = -1;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.constants['isSupported'] = true;
    this.methods.set('getBatteryLevelAsync', async (): Promise<number> => level());
    this.methods.set('getBatteryStateAsync', async (): Promise<number> => state());
    this.methods.set('isLowPowerModeEnabledAsync', async (): Promise<boolean> => saving());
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

  public override observe(event: string, active: boolean): void {
    if (active) {
      this.sample(event);
      this.events.add(event);
      if (this.timer === -1) {
        this.timer = setInterval(() => {
          this.events.forEach((key: string) => this.sample(key));
        }, 2000);
      }
    } else {
      this.events.delete(event);
      this.last.delete(event);
      if (this.events.size === 0) {
        this.destroy();
      }
    }
  }

  public override destroy(): void {
    clearInterval(this.timer);
    this.timer = -1;
    this.events.clear();
    this.last.clear();
  }
}
