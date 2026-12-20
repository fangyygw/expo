import { sensor } from '@kit.SensorServiceKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export const GRAVITY: number = 9.80665;
export const NS_PER_SECOND: number = 1000000000;
const NS_PER_MILLISECOND: number = 1000000;
const THROTTLE_TOLERANCE: number = 0.95;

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
  private observing: boolean = false;
  private running: boolean = false;
  private lastEmitMs: number = 0;
  protected interval: number = 100;
  protected throttleEnabled: boolean = true;
  protected event: string;

  constructor(context: ExpoModuleContext, id: sensor.SensorId, event: string) {
    super(context);
    this.event = event;
    this.methods.set('isAvailableAsync', async (): Promise<boolean> => {
      return await SensorBase.hasSensors([id]);
    });
    this.syncMethods.set('setUpdateInterval', (args: Object[]): Object | null => {
      const interval = args[0] as number;
      if (typeof interval !== 'number' || !Number.isFinite(interval) || interval < 0) {
        throw new ExpoError('ERR_SENSOR_INTERVAL', 'Expected a non-negative interval in milliseconds');
      }
      this.interval = Math.max(1, interval);
      this.lastEmitMs = 0;
      if (this.running) {
        this.stopHardware();
        this.startHardware();
      }
      return null;
    });
  }

  protected static async hasSensors(ids: sensor.SensorId[]): Promise<boolean> {
    try {
      const devices = await sensor.getSensorList();
      const available = devices.map((item: sensor.Sensor) => item.sensorId);
      return ids.every((id: sensor.SensorId) => available.includes(id));
    } catch (_error) {
      return false;
    }
  }

  protected abstract start(options: sensor.Options): void;
  protected abstract stop(): void;

  protected onObservationStart(): void {}

  protected emitReading(payload: Object): void {
    if (!this.throttleEnabled) {
      this.sendEvent(this.event, payload);
      return;
    }
    const now = Date.now();
    const minGap = this.interval * THROTTLE_TOLERANCE;
    if (this.lastEmitMs > 0 && now - this.lastEmitMs < minGap) {
      return;
    }
    this.lastEmitMs = now;
    this.sendEvent(this.event, payload);
  }

  private startHardware(): void {
    if (this.running) {
      return;
    }
    const options: sensor.Options = { interval: Math.round(this.interval * NS_PER_MILLISECOND) };
    this.lastEmitMs = 0;
    try {
      this.start(options);
      this.running = true;
    } catch (error) {
      const err = error as BusinessError;
      console.warn(this.name + ' start failed (' + String(err.code ?? '') + '): ' + (err.message ?? ''));
      this.running = false;
    }
  }

  private stopHardware(): void {
    if (!this.running) {
      return;
    }
    try {
      this.stop();
    } catch (error) {
      const err = error as BusinessError;
      console.warn(this.name + ' stop failed (' + String(err.code ?? '') + '): ' + (err.message ?? ''));
    } finally {
      this.running = false;
      this.lastEmitMs = 0;
    }
  }

  public override observe(event: string, active: boolean): void {
    if (event !== this.event || this.observing === active) {
      return;
    }
    this.observing = active;
    if (active) {
      this.onObservationStart();
      if (this.context.appState !== 'background') {
        this.startHardware();
      }
    } else {
      this.stopHardware();
    }
  }

  public override onAppStateChange(state: string): void {
    if (!this.observing) {
      return;
    }
    if (state === 'background') {
      this.stopHardware();
    } else if (state === 'active') {
      this.startHardware();
    }
  }

  public override destroy(): void {
    this.observing = false;
    this.stopHardware();
  }
}
