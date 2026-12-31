import { AbilityConstant, Want } from '@kit.AbilityKit';
import { KeyboardAvoidMode } from '@kit.ArkUI';
import { dispatchExpoURL, dispatchExpoWant, ExpoPackage } from '@expo-rnoh/expo-modules-core';
import {
  JSBundleProvider,
  RNAbility,
  RNApp,
  RNInstanceOptions,
  RNOHCoreContext,
  RNPackage,
  RNPackageContext,
  ResourceJSBundleProvider
} from '@rnoh/react-native-openharmony';
import { DevLoadingBanner, formatServerLabel } from './DevLoadingBanner';
import { DevMenuOverlay } from './DevMenuOverlay';
import { ExpoMetroBundleProvider } from './ExpoMetroBundleProvider';

export class ExpoAbility extends RNAbility {
  public override onCreate(want: Want, launch?: AbilityConstant.LaunchParam): void {
    super.onCreate(want, launch);
    dispatchExpoWant(this.context, want);
  }

  public override onNewWant(want: Want, launch: AbilityConstant.LaunchParam): void {
    super.onNewWant(want, launch);
    dispatchExpoWant(this.context, want);
    if (want.uri) {
      dispatchExpoURL(this.context, want.uri);
    }
  }

  protected override getPagePath(): string {
    return 'pages/Index';
  }
}

@Component
export struct ExpoRoot {
  public bundle: JSBundleProvider | undefined = undefined;
  public extraPackages: (context: RNPackageContext) => RNPackage[] = () => [];
  public splashIcon: Resource | undefined = undefined;
  public onGoHome: (() => void) | undefined = undefined;
  public hostUrl: string = '';
  @State private menuItems: string[] | null = null;
  @State private containerWidth: number = 360;
  @State private containerHeight: number = 780;
  @StorageLink('ExpoDevMenuAvailable') private devMenuAvailable: boolean = false;
  @StorageLink('ExpoDevMenuOpen') private devMenuOpen: boolean = false;
  public createProvider: ((context: RNPackageContext) => ExpoPackage) | undefined = undefined;
  private provider?: ExpoPackage;
  @State private showSplash: boolean = false;
  @State private opacityValue: number = 1;
  @State private devLoadingMessage: string = '';
  @State private devLoadingTextColor: number | undefined = undefined;
  @State private devLoadingBgColor: number | undefined = undefined;
  private devLoadingCleanups: (() => void)[] = [];
  private wrappedBundleSource: JSBundleProvider | undefined = undefined;
  private wrappedBundleProvider: JSBundleProvider | undefined = undefined;
  private generation: number = 0;
  public enableDebugger: boolean = false;

  aboutToAppear(): void {
    // HarmonyOS defaults to KeyboardAvoidMode.OFFSET, which shifts the ArkUI page visually
    // without updating RNOH C-API touch coordinates (causing taps to miss or hit controls
    // from pre-keyboard positions). Switch default OFFSET mode to RESIZE so layout and hit
    // targets stay aligned while preserving any explicit mode chosen by the host app.
    try {
      const uiCtx = this.getUIContext();
      if (uiCtx.getKeyboardAvoidMode() === KeyboardAvoidMode.OFFSET) {
        uiCtx.setKeyboardAvoidMode(KeyboardAvoidMode.RESIZE);
      }
    } catch (_error) {
      // Ignore if UIContext is not ready yet.
    }
    AppStorage.setOrCreate<boolean>('ExpoDevDebugEnabled', this.enableDebugger);
    if (this.enableDebugger) {
      const initialUrl = this.hostUrl.length > 0 ? this.hostUrl : (this.bundle?.getURL() ?? '');
      if (initialUrl.startsWith('http://') || initialUrl.startsWith('https://')) {
        this.devLoadingMessage = 'Loading from ' + formatServerLabel(initialUrl) + '...';
      }
      const rnoh = AppStorage.get<RNOHCoreContext>('RNOHCoreContext');
      if (rnoh !== undefined) {
        this.devLoadingCleanups.push(
          rnoh.devToolsController.eventEmitter.subscribe(
            'SHOW_DEV_LOADING_VIEW',
            (_rnInstanceId: number, msg: string, color?: number, backgroundColor?: number) => {
              this.devLoadingMessage = msg;
              this.devLoadingTextColor = color;
              this.devLoadingBgColor = backgroundColor;
            }
          )
        );
        this.devLoadingCleanups.push(
          rnoh.devToolsController.eventEmitter.subscribe('HIDE_DEV_LOADING_VIEW', () => {
            this.devLoadingMessage = '';
            this.devLoadingTextColor = undefined;
            this.devLoadingBgColor = undefined;
          })
        );
        this.devLoadingCleanups.push(
          rnoh.devToolsController.eventEmitter.subscribe('RELOAD', () => {
            const target = this.hostUrl.length > 0 ? this.hostUrl : (this.bundle?.getURL() ?? '');
            this.devLoadingMessage =
              target.startsWith('http://') || target.startsWith('https://')
                ? 'Reloading from ' + formatServerLabel(target) + '...'
                : 'Reloading...';
            this.devLoadingTextColor = undefined;
            this.devLoadingBgColor = undefined;
          })
        );
        this.devLoadingCleanups.push(
          rnoh.devToolsController.eventEmitter.subscribe('NEW_ERROR', () => {
            this.devLoadingMessage = '';
            this.devLoadingTextColor = undefined;
            this.devLoadingBgColor = undefined;
          })
        );
      }
    }
  }

  aboutToDisappear(): void {
    for (let i = 0; i < this.devLoadingCleanups.length; i++) {
      this.devLoadingCleanups[i]();
    }
    this.devLoadingCleanups = [];
    this.devLoadingMessage = '';
  }

  private resolveBundleProvider(): JSBundleProvider {
    if (this.bundle) {
      if (this.enableDebugger) {
        const url = this.bundle.getURL();
        const isMetroHttp =
          this.bundle.getHotReloadConfig() !== null &&
          (url.startsWith('http://') || url.startsWith('https://'));
        if (isMetroHttp) {
          if (this.wrappedBundleSource !== this.bundle || this.wrappedBundleProvider === undefined) {
            this.wrappedBundleSource = this.bundle;
            this.wrappedBundleProvider = new ExpoMetroBundleProvider(this.bundle);
          }
          return this.wrappedBundleProvider;
        }
      }
      return this.bundle;
    }
    const hostContext = this.getUIContext().getHostContext();
    if (!hostContext) {
      throw new Error('ExpoRoot host context is missing');
    }
    return new ResourceJSBundleProvider(hostContext.resourceManager, 'index.js', ['main']);
  }

  private options(): RNInstanceOptions {
    return {
      createRNPackages: (context: RNPackageContext): RNPackage[] => {
        const packages = this.extraPackages(context);
        if (!this.createProvider) {
          throw new Error('ExpoRoot requires createProvider');
        }
        const provider = this.createProvider(context);
        this.provider = provider;
        provider.menu = (items: string[] | null): void => {
          this.menuItems = items;
        };
        provider.splash = (visible: boolean, duration: number): void => {
          const token = ++this.generation;
          if (visible || !duration) {
            this.opacityValue = 1;
            this.showSplash = visible;
          } else {
            this.getUIContext().animateTo({
              duration: duration,
              onFinish: () => {
                if (token === this.generation) {
                  this.showSplash = false;
                }
              }
            }, () => {
              this.opacityValue = 0;
            });
          }
        };
        packages.push(provider);
        return packages;
      },
      arkTsComponentNames: ['ExpoSurface'],
      enableCAPIArchitecture: true,
      enableDebugger: this.enableDebugger,
    };
  }

  build() {
    Stack() {
      RNApp({
        appKey: 'main',
        rnInstanceConfig: this.options(),
        jsBundleProvider: this.resolveBundleProvider()
      })
      if ((this.enableDebugger && (this.devMenuAvailable || this.onGoHome !== undefined)) || this.devMenuOpen || this.menuItems !== null) {
        DevMenuOverlay({
          splashIcon: this.splashIcon,
          bundleUrl: this.hostUrl.length > 0 ? this.hostUrl : (this.bundle?.getURL() ?? ''),
          canGoHome: this.onGoHome !== undefined,
          onGoHome: (): void => {
            this.menuItems = null;
            if (this.onGoHome) {
              this.onGoHome();
            }
          },
          onEmitCustomItem: (item: string): void => {
            this.provider?.emitMenu(item);
          },
          onShowRNMenu: (): void => {
            this.provider?.showRNMenu();
          },
          onDismissLegacyMenu: (): void => {
            this.menuItems = null;
          },
          containerWidth: this.containerWidth,
          containerHeight: this.containerHeight,
          legacyMenuItems: this.menuItems,
        })
      }
      if (this.showSplash) {
        Stack() {
          if (this.splashIcon) {
            Image(this.splashIcon).width(96).height(96).objectFit(ImageFit.Contain)
          }
        }
        .width('100%')
        .height('100%')
        .backgroundColor(Color.White)
        .opacity(this.opacityValue)
        .hitTestBehavior(HitTestMode.Block)
      }
      if (this.enableDebugger) {
        DevLoadingBanner({
          rawMessage: this.devLoadingMessage,
          textColorInt: this.devLoadingTextColor,
          bgColorInt: this.devLoadingBgColor
        })
      }
    }
    .width('100%')
    .height('100%')
    .onAreaChange((_oldArea: Area, newArea: Area) => {
      const nextWidth = Number(newArea.width);
      const nextHeight = Number(newArea.height);
      if (nextWidth > 0) {
        this.containerWidth = nextWidth;
      }
      if (nextHeight > 0) {
        this.containerHeight = nextHeight;
      }
    })
  }
}
