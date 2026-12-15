import { sensor } from '@kit.SensorServiceKit';
import { abilityAccessCtrl } from '@kit.AbilityKit';
import { ExpoModuleContext } from '@expo-rnoh/expo-modules-core';
import { SensorBase } from './SensorBase';

class MotionPermission {
  public status: string;
  public granted: boolean;
  public canAskAgain: boolean;
  public expires: string = 'never';

  constructor(granted: boolean, canAskAgain: boolean) {
    this.status = granted ? 'granted' : 'denied';
    this.granted = granted;
    this.canAskAgain = canAskAgain;
  }
}

class Steps {
  public steps: number;

  constructor(count: number) {
    this.steps = count;
  }
}

export class PedometerModule extends SensorBase {
  public name: string = 'ExponentPedometer';
  private initial: number = -1;
  private reading = (data: sensor.PedometerResponse): void => {
    if (this.initial < 0 || data.steps < this.initial) {
      this.initial = Math.max(0, data.steps - 1);
    }
    this.sendEvent(this.event, new Steps(data.steps - this.initial));
  };

  constructor(context: ExpoModuleContext) {
    super(context, sensor.SensorId.PEDOMETER, 'Exponent.pedometerUpdate');
    this.methods.set('getPermissionsAsync', async (): Promise<MotionPermission> => {
      const manager = abilityAccessCtrl.createAtManager();
      const token = context.ability.applicationInfo.accessTokenId;
      const result = manager.checkAccessTokenSync(token, 'ohos.permission.ACTIVITY_MOTION');
      return new MotionPermission(result === abilityAccessCtrl.GrantStatus.PERMISSION_GRANTED, true);
    });
    this.methods.set('requestPermissionsAsync', async (): Promise<MotionPermission> => {
      const manager = abilityAccessCtrl.createAtManager();
      const result = await manager.requestPermissionsFromUser(context.ability, ['ohos.permission.ACTIVITY_MOTION']);
      return new MotionPermission(result.authResults[0] === 0, result.dialogShownResults?.[0] ?? true);
    });
  }

  protected override start(options: sensor.Options): void {
    this.initial = -1;
    sensor.on(sensor.SensorId.PEDOMETER, this.reading, options);
  }

  protected override stop(): void {
    sensor.off(sensor.SensorId.PEDOMETER, this.reading);
  }
}
