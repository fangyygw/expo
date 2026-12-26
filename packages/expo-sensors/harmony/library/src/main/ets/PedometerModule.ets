import { sensor } from '@kit.SensorServiceKit';
import { BusinessError } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  ExpoError,
  ExpoModuleContext,
  ExpoPermission,
  ExpoPermissions,
  ModuleDefinition,
  ModuleDefinitionData,
} from '@expo-rnoh/expo-modules-core';
import { SensorBase } from './SensorBase';

class Steps {
  public steps: number;

  constructor(count: number) {
    this.steps = count;
  }
}

export class PedometerModule extends SensorBase {
  private initial: number = -1;
  private reading = (data: sensor.PedometerResponse): void => {
    if (this.initial < 0 || data.steps < this.initial) {
      this.initial = Math.max(0, data.steps - 1);
    }
    this.emitReading(new Steps(data.steps - this.initial));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.PEDOMETER, 'Exponent.pedometerUpdate');
    this.throttleEnabled = false;
  }

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      this.defineSensor('ExponentPedometer');
      const permissions = new ExpoPermissions(this.appContext);
      AsyncFunction('getPermissionsAsync', async (): Promise<ExpoPermission> => {
        try {
          return permissions.check('ohos.permission.ACTIVITY_MOTION');
        } catch (_error) {
          return new ExpoPermission(false, false, true);
        }
      });
      AsyncFunction('requestPermissionsAsync', async (): Promise<ExpoPermission> => {
        try {
          return await permissions.request(['ohos.permission.ACTIVITY_MOTION']);
        } catch (error) {
          const err = error as BusinessError;
          if (err.code === 12100001) {
            throw new ExpoError(
              'ERR_PEDOMETER_PERMISSION',
              'ohos.permission.ACTIVITY_MOTION is not declared in module.json5'
            );
          }
          return new ExpoPermission(false, false, true);
        }
      });
    });
  }

  protected override onObservationStart(): void {
    this.initial = -1;
  }

  protected override start(options: sensor.Options): void {
    sensor.on(sensor.SensorId.PEDOMETER, this.reading, options);
  }

  protected override stop(): void {
    try {
      sensor.off(sensor.SensorId.PEDOMETER, this.reading);
    } catch (_error) {
      // Ignore teardown errors when sensor is already stopped or unavailable.
    }
  }
}
