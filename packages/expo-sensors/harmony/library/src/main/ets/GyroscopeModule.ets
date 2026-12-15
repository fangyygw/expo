import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { SensorBase, Vector } from './SensorBase';

export class GyroscopeModule extends SensorBase {
  public name: string = 'ExponentGyroscope';
  private reading = (data: sensor.GyroscopeResponse): void => {
    this.sendEvent(this.event, new Vector(data.x, data.y, data.z, data.timestamp));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.GYROSCOPE, 'gyroscopeDidUpdate');
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.GYROSCOPE, this.reading, options);
  }

  protected override stop(): void {
    sensor.off(sensor.SensorId.GYROSCOPE, this.reading);
  }
}
