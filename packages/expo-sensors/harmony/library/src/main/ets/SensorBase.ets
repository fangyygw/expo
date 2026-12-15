import { sensor } from '@kit.SensorServiceKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export const GRAVITY: number = 9.80665;
export const NS_PER_SECOND: number = 1000000000;

export class Vector {
  public x: number;
  public y: number;
  public z: number;
  public timestamp: number;

  constructor(x: number, y: number, z: number, timestamp: number, scale: number = 1) {
    this.x = x / scale;
    this.y = y / scale;
    this.z = z / scale;
    this.timestamp = timestamp / NS_PER_SECOND;
  }
}

export abstract class SensorBase extends ExpoModule {
  private active: boolean = false;
  protected interval: number = 100;
  protected event: string;

  constructor(context: ExpoModuleContext, id: sensor.SensorId, event: string) {
    super(context);
    this.event = event;
    this.methods.set('isAvailableAsync', async (): Promise<boolean> => {
      const devices = await sensor.getSensorList();
      return devices.some((item: sensor.Sensor) => item.sensorId === id);
    });
    this.syncMethods.set('setUpdateInterval', (args: Object[]) => {
      const interval = args[0] as number;
      if (!Number.isFinite(interval) || interval < 0) {
        throw new ExpoError('ERR_SENSOR_INTERVAL', 'Expected a non-negative interval in milliseconds');
      }
      this.interval = Math.max(1, interval);
      if (this.active) {
        this.destroy();
        this.observe(event, true);
      }
      return null;
    });
  }

  protected abstract start(options: sensor.Options): void;
  protected abstract stop(): void;

  public override observe(event: string, active: boolean): void {
    if (event !== this.event || this.active === active) {
      return;
    }
    if (active) {
      this.start({ interval: Math.round(this.interval * 1000000) });
    } else {
      this.stop();
    }
    this.active = active;
  }

  public override destroy(): void {
    this.observe(this.event, false);
  }
}
