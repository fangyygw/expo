import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext, ModuleDefinition, ModuleDefinitionData } from '@expo-rnoh/expo-modules-core';
import { NS_PER_SECOND, SensorBase } from './SensorBase';

class Reading {
  public pressure: number;
  public timestamp: number;

  constructor(data: sensor.BarometerResponse) {
    this.pressure = data.pressure;
    this.timestamp = data.timestamp / NS_PER_SECOND;
  }
}

export class BarometerModule extends SensorBase {
  private reading = (data: sensor.BarometerResponse): void => {
    this.emitReading(new Reading(data));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.BAROMETER, 'barometerDidUpdate');
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      this.defineSensor('ExpoBarometer');
    });
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.BAROMETER, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.BAROMETER, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
