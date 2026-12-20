import { display, window } from '@kit.ArkUI';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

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

export class ScreenOrientationModule extends ExpoModule {
  public name: string = 'ExpoScreenOrientation';
  private initialOrientation: window.Orientation | undefined = undefined;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('lockAsync', (args: Object[]) => this.lock(args[0] as number));
    this.methods.set('lockPlatformAsync', (args: Object[]) => this.lock(android.indexOf(args[0] as number)));
    this.methods.set('getOrientationAsync', async (): Promise<number> => rotation());
    this.methods.set('getOrientationLockAsync', async (): Promise<number> => {
      const index = await this.current();
      return index < 0 ? 8 : index;
    });
    this.methods.set('getPlatformOrientationLockAsync', async (): Promise<number> => {
      const index = await this.current();
      return index < 0 ? -1 : android[index];
    });
    this.methods.set('supportsOrientationLockAsync', async (args: Object[]): Promise<boolean> => {
      return supports(args[0] as number);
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

  public override destroy(): void {
    const previous = this.initialOrientation;
    this.initialOrientation = undefined;
    if (previous !== undefined) {
      window.getLastWindow(this.context.ability)
        .then((host: window.Window) => host.setPreferredOrientation(previous))
        .catch((error: Error) => console.warn(error.message));
    }
  }
}
