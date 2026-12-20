import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface SplashOptions {
  duration?: number;
  fade?: boolean;
}

export class SplashScreenModule extends ExpoModule {
  public name: string = 'ExpoSplashScreen';
  private static savedDuration: number = 400;
  private static savedFade: boolean = true;
  private manual: boolean = false;
  private hidden: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('preventAutoHideAsync', async (): Promise<boolean> => {
      this.manual = true;
      if (!this.hidden) {
        this.context.splash(true, 0);
      }
      return true;
    });
    this.methods.set('internalPreventAutoHideAsync', async (): Promise<undefined> => {
      if (!this.hidden) {
        this.context.splash(true, 0);
      }
      return undefined;
    });
    this.methods.set('internalMaybeHideAsync', async (): Promise<undefined> => {
      if (!this.manual) {
        this.hide();
      }
      return undefined;
    });
    this.syncMethods.set('setOptions', (args: Object[]) => {
      const raw: Object | null | undefined = args.length > 0 ? args[0] : null;
      if (raw !== null && raw !== undefined && (typeof raw !== 'object' || Array.isArray(raw))) {
        throw new ExpoError('ERR_SPLASH_SCREEN_OPTIONS', 'Expected an options object');
      }
      const options = raw as SplashOptions | null | undefined;
      const duration = options?.duration ?? 400;
      const fade = options?.fade ?? true;
      if (
        typeof duration !== 'number' ||
        !Number.isFinite(duration) ||
        duration < 0 ||
        duration > 2147483547 ||
        typeof fade !== 'boolean'
      ) {
        throw new ExpoError('ERR_SPLASH_SCREEN_OPTIONS', 'Invalid duration or fade');
      }
      SplashScreenModule.savedDuration = duration;
      SplashScreenModule.savedFade = fade;
      return null;
    });
    this.syncMethods.set('hide', () => this.hide());
    this.methods.set('hideAsync', async (): Promise<undefined> => {
      this.hide();
      return undefined;
    });
  }

  private hide(): null {
    if (!this.hidden) {
      this.hidden = true;
      this.context.splash(false, SplashScreenModule.savedFade ? SplashScreenModule.savedDuration : 0);
    }
    return null;
  }

  public override destroy(): void {
    this.hidden = true;
    this.context.splash(false, 0);
  }
}
