import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { SensorBase, Vector } from './SensorBase';

export class GyroscopeModule extends SensorBase {
  public name: string = 'ExponentGyroscope';
  private reading = (data: sensor.GyroscopeResponse): void => {
    this.emitReading(new Vector(data.x, data.y, data.z, data.timestamp));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.GYROSCOPE, 'gyroscopeDidUpdate');
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.GYROSCOPE, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.GYROSCOPE, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
