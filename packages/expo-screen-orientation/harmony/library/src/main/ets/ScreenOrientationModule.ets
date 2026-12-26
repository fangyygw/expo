import { display, window } from '@kit.ArkUI';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

// The first index is the public Expo OrientationLock value. Keep the second
// table aligned with Android OrientationAttr so existing platform options work.
const locks: window.Orientation[] = [
  window.Orientation.UNSPECIFIED,
  window.Orientation.AUTO_ROTATION,
  window.Orientation.AUTO_ROTATION_PORTRAIT,
  window.Orientation.PORTRAIT,
  window.Orientation.PORTRAIT_INVERTED,
  window.Orientation.AUTO_ROTATION_LANDSCAPE,
  window.Orientation.LANDSCAPE_INVERTED,
  window.Orientation.LANDSCAPE
];
const android: number[] = [-1, 10, 7, 1, 9, 6, 8, 0];

function rotation(): number {
  try {
    switch (display.getDefaultDisplaySync().orientation) {
      case display.Orientation.PORTRAIT:
        return 1;
      case display.Orientation.PORTRAIT_INVERTED:
        return 2;
      case display.Orientation.LANDSCAPE_INVERTED:
        return 3;
      case display.Orientation.LANDSCAPE:
        return 4;
      default:
        return 0;
    }
  } catch (error) {
    const err = error as Error;
    console.warn(err.message);
    return 0;
  }
}

function supports(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < locks.length;
}

export class ScreenOrientationModule extends Module {
  private initialOrientation: window.Orientation | undefined = undefined;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoScreenOrientation');
      AsyncFunction('lockAsync', (args: Object[]) =>
        this.lock(args.length > 0 && typeof args[0] === 'number' ? (args[0] as number) : -999)
      );
      AsyncFunction('lockPlatformAsync', (args: Object[]) =>
        this.lock(
          args.length > 0 && typeof args[0] === 'number'
            ? android.indexOf(args[0] as number)
            : -1
        )
      );
      AsyncFunction('getOrientationAsync', async (): Promise<number> => rotation());
      AsyncFunction('getOrientationLockAsync', async (): Promise<number> => {
        const index = await this.current();
        return index < 0 ? 8 : index;
      });
      AsyncFunction('getPlatformOrientationLockAsync', async (): Promise<number> => {
        const index = await this.current();
        return index < 0 ? -1 : android[index];
      });
      AsyncFunction('supportsOrientationLockAsync', async (args: Object[]): Promise<boolean> => {
        return supports(args.length > 0 && typeof args[0] === 'number' ? (args[0] as number) : -999);
      });
      OnDestroy(() => {
        const previous = this.initialOrientation;
        this.initialOrientation = undefined;
        if (previous !== undefined) {
          window.getLastWindow(this.appContext.ability)
            .then((host: window.Window) => host.setPreferredOrientation(previous))
            .catch((error: Error) => console.warn(error.message));
        }
      });
    });
  }

  private async current(): Promise<number> {
    const host = await window.getLastWindow(this.context.ability);
    return locks.indexOf(host.getPreferredOrientation());
  }

  private async lock(index: number): Promise<null> {
    if (!supports(index)) {
      throw new ExpoError('ERR_INVALID_ORIENTATION_LOCK', 'Unsupported orientation lock');
    }
    const host = await window.getLastWindow(this.context.ability);
    if (this.initialOrientation === undefined) {
      this.initialOrientation = host.getPreferredOrientation();
    }
    await host.setPreferredOrientation(locks[index]);
    return null;
  }
}
