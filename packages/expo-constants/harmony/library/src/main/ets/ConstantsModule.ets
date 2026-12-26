import { bundleManager } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { display, font, UIContext, window } from '@kit.ArkUI';
import { webview } from '@kit.ArkWeb';
import { deviceInfo, settings } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  Constant,
  ExpoModuleContext,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

let webEngineInitialized: boolean = false;

function addFontName(fonts: Set<string>, value: string): void {
  const trimmed = value.trim();
  if (trimmed.length > 0) {
    fonts.add(trimmed);
  }
}

function readStatusBarHeight(context: ExpoModuleContext): number {
  try {
    const mainWindow = context.ability.windowStage.getMainWindowSync();
    const avoidArea = mainWindow.getWindowAvoidArea(window.AvoidAreaType.TYPE_SYSTEM);
    const heightPx = avoidArea.topRect.height;
    if (heightPx <= 0) {
      return 0;
    }
    const uiContext: UIContext = mainWindow.getUIContext();
    if (uiContext.isAvailable()) {
      return uiContext.px2vp(heightPx);
    }
    const density = display.getDefaultDisplaySync().densityPixels;
    if (Number.isFinite(density) && density > 0) {
      return heightPx / density;
    }
    return 0;
  } catch (error) {
    console.warn('ExponentConstants failed to read statusBarHeight: ' + (error as Error).message);
    return 0;
  }
}

function readSystemFonts(context: ExpoModuleContext): string[] {
  const fonts: Set<string> = new Set<string>();
  const defaults: string[] = ['HarmonyOS Sans', 'sans-serif', 'serif', 'monospace'];
  for (let i = 0; i < defaults.length; i++) {
    addFontName(fonts, defaults[i]);
  }
  try {
    const fontConfig = font.getUIFontConfig();
    if (fontConfig) {
      for (let i = 0; i < fontConfig.generic.length; i++) {
        const genericInfo = fontConfig.generic[i];
        addFontName(fonts, genericInfo.family);
        for (let j = 0; j < genericInfo.alias.length; j++) {
          addFontName(fonts, genericInfo.alias[j].name);
        }
      }
      for (let i = 0; i < fontConfig.fallbackGroups.length; i++) {
        const group = fontConfig.fallbackGroups[i];
        addFontName(fonts, group.fontSetName);
        for (let j = 0; j < group.fallback.length; j++) {
          addFontName(fonts, group.fallback[j].family);
        }
      }
    }
  } catch (error) {
    console.warn('ExponentConstants getUIFontConfig failed: ' + (error as Error).message);
  }
  try {
    const uiContext: UIContext = context.ability.windowStage.getMainWindowSync().getUIContext();
    const systemList: string[] = uiContext.getFont().getSystemFontList();
    for (let i = 0; i < systemList.length; i++) {
      addFontName(fonts, systemList[i]);
    }
  } catch (error) {
    console.warn('ExponentConstants getSystemFontList failed: ' + (error as Error).message);
  }
  return Array.from(fonts).sort();
}

function readDeviceName(context: ExpoModuleContext): string | undefined {
  try {
    const settingName = settings.getValueSync(context.ability, settings.general.DEVICE_NAME, '');
    if (settingName && settingName.trim().length > 0) {
      return settingName.trim();
    }
  } catch (error) {
    // Fall back to deviceInfo when the settings database entry is unavailable.
    console.warn('ExponentConstants settings DEVICE_NAME unavailable: ' + (error as Error).message);
  }
  if (deviceInfo.marketName && deviceInfo.marketName.trim().length > 0) {
    return deviceInfo.marketName.trim();
  }
  if (deviceInfo.productModel && deviceInfo.productModel.trim().length > 0) {
    return deviceInfo.productModel.trim();
  }
  return undefined;
}

export class ConstantsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExponentConstants');
      Constant('executionEnvironment', (): string => 'bare');
      Constant('sessionId', (): string => util.generateRandomUUID(true));
      Constant('isHeadless', (): boolean => false);
      Constant('systemVersion', (): number => deviceInfo.sdkApiVersion);
      Constant('statusBarHeight', (): number => readStatusBarHeight(this.appContext));
      Constant('systemFonts', (): string[] => readSystemFonts(this.appContext));

      const deviceName = readDeviceName(this.appContext);
      if (deviceName !== undefined) {
        Constant('deviceName', (): string => deviceName);
      }

      let debugMode: boolean = false;
      let bundleName: string = '';
      let versionName: string = '';
      let versionCode: number = 0;
      try {
        const bundleInfo = bundleManager.getBundleInfoForSelfSync(
          bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION
        );
        bundleName = bundleInfo.name;
        versionName = bundleInfo.versionName;
        versionCode = bundleInfo.versionCode;
        if (bundleInfo.appInfo) {
          debugMode = bundleInfo.appInfo.debug;
        }
      } catch (error) {
        console.warn('ExponentConstants failed to read bundle info: ' + (error as Error).message);
      }
      Constant('debugMode', (): boolean => debugMode);

      const harmonyPlatform: Record<string, Object> = {};
      harmonyPlatform['bundleName'] = bundleName;
      harmonyPlatform['versionName'] = versionName;
      harmonyPlatform['versionCode'] = versionCode;
      harmonyPlatform['osFullName'] = deviceInfo.osFullName;
      const platformManifest: Record<string, Object> = {};
      platformManifest['harmony'] = harmonyPlatform;
      Constant('platform', (): Record<string, Object> => platformManifest);

      const launchUri = this.appContext.launchUri;
      if (typeof launchUri === 'string' && launchUri.length > 0) {
        Constant('intentUri', (): string => launchUri);
      }

      AsyncFunction('getWebViewUserAgentAsync', async (): Promise<string | null> => {
        if (!canIUse('SystemCapability.Web.Webview.Core')) {
          return null;
        }
        try {
          if (!webEngineInitialized) {
            webview.WebviewController.initializeWebEngine();
            webEngineInitialized = true;
          }
          const ua = webview.WebviewController.getDefaultUserAgent();
          return ua.length > 0 ? ua : null;
        } catch (error) {
          console.warn('ExponentConstants getWebViewUserAgentAsync failed: ' + (error as Error).message);
          return null;
        }
      });

      const resources = this.appContext.ability.resourceManager;
      try {
        const bytes = resources.getRawFileContentSync('app.config');
        const configText = util.TextDecoder.create('utf-8').decodeToString(bytes);
        const parsed = JSON.parse(configText) as Object;
        Constant('manifest', (): Object => parsed);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const manifestRecord = parsed as Record<string, Object>;
          const runtimeVersion = manifestRecord['runtimeVersion'];
          if (typeof runtimeVersion === 'string' && runtimeVersion.length > 0) {
            Constant('expoRuntimeVersion', (): string => runtimeVersion);
          }
        }
      } catch (error) {
        console.warn('Expo could not load the embedded public app.config: ' + (error as Error).message);
      }
    });
  }
}
