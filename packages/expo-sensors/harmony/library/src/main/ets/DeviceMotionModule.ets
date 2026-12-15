import { sensor } from '@kit.SensorServiceKit';
import { display } from '@kit.ArkUI';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { GRAVITY, NS_PER_SECOND, SensorBase, Vector } from './SensorBase';

class Angles {
  public alpha: number;
  public beta: number;
  public gamma: number;
  public timestamp: number;

  constructor(alpha: number, beta: number, gamma: number, timestamp: number) {
    this.alpha = alpha;
    this.beta = beta;
    this.gamma = gamma;
    this.timestamp = timestamp / NS_PER_SECOND;
  }
}

class Motion {
  public acceleration: Vector | null = null;
  public accelerationIncludingGravity: Vector;
  public rotation: Angles;
  public rotationRate: Angles | null = null;
  public interval: number;
  public orientation: number;

  constructor(raw: Vector, rotation: Angles, interval: number) {
    this.accelerationIncludingGravity = raw;
    this.rotation = rotation;
    this.interval = interval;
    const degrees = display.getDefaultDisplaySync().rotation * 90;
    this.orientation = degrees === 270 ? -90 : degrees;
  }
}

export class DeviceMotionModule extends SensorBase {
  public name: string = 'ExponentDeviceMotion';
  private angles: Angles | null = null;
  private rate: Angles | null = null;
  private linear: Vector | null = null;
  private dispose: Array<() => void> = [];
  private onOrientation = (value: sensor.OrientationResponse): void => {
    const scale = Math.PI / 180;
    this.angles = new Angles(-value.alpha * scale, -value.beta * scale, value.gamma * scale, value.timestamp);
  };
  private onGyro = (value: sensor.GyroscopeResponse): void => {
    const scale = 180 / Math.PI;
    this.rate = new Angles(value.x * scale, value.y * scale, value.z * scale, value.timestamp);
  };
  private onLinear = (value: sensor.LinearAccelerometerResponse): void => {
    this.linear = new Vector(value.x, value.y, value.z, value.timestamp);
  };
  private onGravity = (value: sensor.AccelerometerResponse): void => {
    if (this.angles === null) {
      return;
    }
    const raw = new Vector(value.x, value.y, value.z, value.timestamp);
    const result = new Motion(raw, this.angles, this.interval);
    result.rotationRate = this.rate;
    result.acceleration = this.linear;
    this.sendEvent(this.event, result);
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.ACCELEROMETER, 'deviceMotionDidUpdate');
    this.constants['Gravity'] = GRAVITY;
    this.methods.set('isAvailableAsync', async (): Promise<boolean> => {
      const ids = (await sensor.getSensorList()).map((device: sensor.Sensor) => device.sensorId);
      return ids.includes(sensor.SensorId.ACCELEROMETER) && ids.includes(sensor.SensorId.ORIENTATION);
    });
  }

  protected override start(options: sensor.Options): void {
    try {
      sensor.on(sensor.SensorId.ORIENTATION, this.onOrientation, options);
      this.dispose.push(() => sensor.off(sensor.SensorId.ORIENTATION, this.onOrientation));
      sensor.on(sensor.SensorId.ACCELEROMETER, this.onGravity, options);
      this.dispose.push(() => sensor.off(sensor.SensorId.ACCELEROMETER, this.onGravity));
    } catch (error) {
      this.stop();
      throw error as Error;
    }
    try {
      sensor.on(sensor.SensorId.GYROSCOPE, this.onGyro, options);
      this.dispose.push(() => sensor.off(sensor.SensorId.GYROSCOPE, this.onGyro));
    } catch (error) {
      this.rate = null;
    }
    try {
      sensor.on(sensor.SensorId.LINEAR_ACCELEROMETER, this.onLinear, options);
      this.dispose.push(() => sensor.off(sensor.SensorId.LINEAR_ACCELEROMETER, this.onLinear));
    } catch (error) {
      this.linear = null;
    }
  }

  protected override stop(): void {
    this.dispose.forEach((remove: () => void) => remove());
    this.dispose = [];
    this.angles = null;
    this.rate = null;
    this.linear = null;
  }
}
