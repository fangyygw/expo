import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext, ModuleDefinition, ModuleDefinitionData } from '@expo-rnoh/expo-modules-core';
import { SensorBase, Vector } from './SensorBase';

export class MagnetometerUncalibratedModule extends SensorBase {
  private reading = (data: sensor.MagneticFieldUncalibratedResponse): void => {
    this.emitReading(new Vector(data.x, data.y, data.z, data.timestamp));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.MAGNETIC_FIELD_UNCALIBRATED, 'magnetometerUncalibratedDidUpdate');
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      this.defineSensor('ExponentMagnetometerUncalibrated');
    });
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.MAGNETIC_FIELD_UNCALIBRATED, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.MAGNETIC_FIELD_UNCALIBRATED, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
