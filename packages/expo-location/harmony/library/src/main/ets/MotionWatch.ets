import { ApplicationStateChangeCallback } from '@kit.AbilityKit';
import { stationary } from '@kit.MultimodalAwarenessKit';
import { sensor } from '@kit.SensorServiceKit';
import { ExpoError, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class ActivityState {
  public detected: boolean;
  public confidence: number;
  constructor(detected: boolean, confidence: number) {
    this.detected = detected;
    this.confidence = detected ? confidence : 0;
  }
}

class MotionSample {
  public activities: Record<string, ActivityState>;
  public timestamp: number = Date.now();
  constructor(type: string, confidence: number) {
    this.activities = {};
    for (const key of ['automotive', 'cycling', 'running', 'walking', 'stationary', 'unknown']) {
      this.activities[key] = new ActivityState(key === type, confidence);
    }
  }
}

class MotionEvent {
  public watchId: number;
  public activity: MotionSample;
  constructor(watchId: number, type: string, confidence: number) {
    this.watchId = watchId;
    this.activity = new MotionSample(type, confidence);
  }
}

class MotionError {
  public watchId: number;
  public reason: string;
  constructor(watchId: number, reason: string) {
    this.watchId = watchId;
    this.reason = reason;
  }
}

// Only describe observations the device can make. Step detection alone cannot
// identify a vehicle or bicycle; use "unknown" when no fresh signal is available.
export class MotionWatch {
  private life: ApplicationStateChangeCallback = {
    onApplicationForeground: (): void => this.onApplicationForeground(),
    onApplicationBackground: (): void => this.onApplicationBackground()
  };
  private context: ExpoModuleContext;
  private id: number;
  private steps: boolean = false;
  private still: boolean = false;
  private attached: boolean = false;
  private timeout: number = -1;
  private onceTimer: number = -1;
  private previous: string = '';
  private times: number[] = [];
  private onStep = (reading: sensor.PedometerDetectionResponse): void => {
    if (reading.scalar === 1 && this.steps) {
      const now = Date.now();
      const last = this.times[this.times.length - 1];
      if (this.times.length && now - last < 180 && now >= last) return;
      if (this.times.length && (now <= last || now - last > 1500)) this.times = [];
      this.times.push(now);
      if (this.times.length > 9) this.times.shift();
      // Require sustained cadence. No vehicle inference from pedometer data.
      const elapsed = now - this.times[0];
      const rapid = this.times.length === 9 && elapsed <= 3000;
      this.send(rapid ? 'running' : 'walking', 0);
      this.deferUnknown(4000);
    }
  };
  private onStill = (value: stationary.ActivityResponse): void => {
    if (!this.still) return;
    clearTimeout(this.timeout);
    this.times = [];
    this.send(value.state === stationary.ActivityState.ENTER ? 'stationary' : 'unknown', 1);
  };

  constructor(context: ExpoModuleContext, id: number) {
    this.context = context;
    this.id = id;
  }

  private send(type: string, confidence: number): void {
    if (type === this.previous || !this.attached) return;
    this.previous = type;
    this.context.sendModuleEvent('ExpoLocation', 'Expo.motionActivityChanged', new MotionEvent(this.id, type, confidence));
  }

  private deferUnknown(ms: number): void {
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.send('unknown', 0), ms);
  }

  private resume(): void {
    if (this.steps || this.still || !this.attached) return;
    if (canIUse('SystemCapability.Msdp.DeviceStatus.Stationary')) {
      try {
        stationary.on('still', stationary.ActivityEvent.ENTER_EXIT, 1000000000, this.onStill);
        this.still = true;
        this.onceTimer = setTimeout(() => {
          this.onceTimer = -1;
          if (this.still && this.attached) {
            try {
              stationary.once('still', this.onStill);
            } catch (_err) {
              // Ignore once error when stationary signal is unavailable.
            }
          }
        }, 0);
      } catch (error) {
        console.warn('Static activity signal unavailable: ' + (error as Error).message);
      }
    }
    try {
      sensor.on(sensor.SensorId.PEDOMETER_DETECTION, this.onStep);
      this.steps = true;
    } catch (error) {
      if (!this.still) throw new ExpoError('ERR_LOCATION_MOTION_UNAVAILABLE', (error as Error).message);
    }
    if (this.previous !== 'stationary') this.deferUnknown(3500);
  }

  public start(): void {
    this.context.ability.getApplicationContext().on('applicationStateChange', this.life);
    this.attached = true;
    try {
      this.resume();
    } catch (error) {
      this.stop();
      throw error as Error;
    }
  }

  public onApplicationBackground(): void {
    clearTimeout(this.timeout);
    clearTimeout(this.onceTimer);
    this.onceTimer = -1;
    this.previous = '';
    this.times = [];
    if (this.steps) {
      this.steps = false;
      try {
        sensor.off(sensor.SensorId.PEDOMETER_DETECTION, this.onStep);
      } catch (_error) {
        // Ignore teardown errors.
      }
    }
    if (this.still) {
      this.still = false;
      try {
        stationary.off('still', stationary.ActivityEvent.ENTER_EXIT, this.onStill);
      } catch (_error) {
        // Ignore teardown errors.
      }
    }
  }

  public onApplicationForeground(): void {
    try {
      this.resume();
    } catch (error) {
      this.context.sendModuleEvent('ExpoLocation', 'Expo.locationError', new MotionError(this.id, (error as Error).message));
    }
  }

  public stop(): void {
    if (!this.attached) return;
    this.attached = false;
    try {
      this.context.ability.getApplicationContext().off('applicationStateChange', this.life);
    } catch (_error) {
      // Ignore teardown errors.
    }
    this.onApplicationBackground();
  }
}
