import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { SensorBase, Vector } from './SensorBase';

export class MagnetometerModule extends SensorBase {
  public name: string = 'ExponentMagnetometer';
  private reading = (data: sensor.MagneticFieldResponse): void => {
    this.sendEvent(this.event, new Vector(data.x, data.y, data.z, data.timestamp));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.MAGNETIC_FIELD, 'magnetometerDidUpdate');
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.MAGNETIC_FIELD, this.reading, options);
  }

  protected override stop(): void {
    sensor.off(sensor.SensorId.MAGNETIC_FIELD, this.reading);
  }
}
