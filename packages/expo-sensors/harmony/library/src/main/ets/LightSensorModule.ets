import { sensor } from '@kit.SensorServiceKit';
import { ExpoModuleContext, ModuleDefinition, ModuleDefinitionData } from '@expo-rnoh/expo-modules-core';
import { NS_PER_SECOND, SensorBase } from './SensorBase';

class Reading {
  public illuminance: number;
  public timestamp: number;

  constructor(data: sensor.LightResponse) {
    this.illuminance = data.intensity;
    this.timestamp = data.timestamp / NS_PER_SECOND;
  }
}

export class LightSensorModule extends SensorBase {
  private reading = (data: sensor.LightResponse): void => {
    this.emitReading(new Reading(data));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.AMBIENT_LIGHT, 'lightSensorDidUpdate');
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      this.defineSensor('ExpoLightSensor');
    });
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.AMBIENT_LIGHT, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.AMBIENT_LIGHT, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
