import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext, ModuleDefinition, ModuleDefinitionData } from '@expo-rnoh/expo-modules-core';
import { GRAVITY, SensorBase, Vector } from './SensorBase';

export class AccelerometerModule extends SensorBase {
  private reading = (data: sensor.AccelerometerResponse): void => {
    this.emitReading(new Vector(data.x, data.y, data.z, data.timestamp, GRAVITY));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.ACCELEROMETER, 'accelerometerDidUpdate');
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      this.defineSensor('ExponentAccelerometer');
    });
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.ACCELEROMETER, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.ACCELEROMETER, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
