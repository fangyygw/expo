import {
  AsyncFunction,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy
} from '@expo-rnoh/expo-modules-core';

interface SplashOptions {
  duration?: number;
  fade?: boolean;
}

export class SplashScreenModule extends Module {
  private static savedDuration: number = 400;
  private static savedFade: boolean = true;
  private manual: boolean = false;
  private hidden: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoSplashScreen');
      AsyncFunction('preventAutoHideAsync', async (): Promise<boolean> => {
        this.manual = true;
        if (!this.hidden) {
          this.appContext.splash(true, 0);
        }
        return true;
      });
      AsyncFunction('internalPreventAutoHideAsync', async (): Promise<undefined> => {
        if (!this.hidden) {
          this.appContext.splash(true, 0);
        }
        return undefined;
      });
      AsyncFunction('internalMaybeHideAsync', async (): Promise<undefined> => {
        if (!this.manual) {
          this.hide();
        }
        return undefined;
      });
      Function('setOptions', (args: Object[]): null => {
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
      Function('hide', (): null => this.hide());
      AsyncFunction('hideAsync', async (): Promise<undefined> => {
        this.hide();
        return undefined;
      });
      OnDestroy(() => {
        this.hidden = true;
        this.appContext.splash(false, 0);
      });
    });
  }

  private hide(): null {
    if (!this.hidden) {
      this.hidden = true;
      this.context.splash(false, SplashScreenModule.savedFade ? SplashScreenModule.savedDuration : 0);
    }
    return null;
  }
}
