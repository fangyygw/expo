import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext, ModuleDefinition, ModuleDefinitionData } from '@expo-rnoh/expo-modules-core';
import { SensorBase, Vector } from './SensorBase';

export class MagnetometerModule extends SensorBase {
  private reading = (data: sensor.MagneticFieldResponse): void => {
    this.emitReading(new Vector(data.x, data.y, data.z, data.timestamp));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.MAGNETIC_FIELD, 'magnetometerDidUpdate');
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      this.defineSensor('ExponentMagnetometer');
    });
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.MAGNETIC_FIELD, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.MAGNETIC_FIELD, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
