import { methodCases as expo } from '../expo/config';
import { methodCases as ageRange } from '../expo-age-range/config';
import { methodCases as appIntegrity } from '../expo-app-integrity/config';
import { methodCases as appleAuth } from '../expo-apple-authentication/config';
import { methodCases as asset } from '../expo-asset/config';
import { methodCases as authSession } from '../expo-auth-session/config';
import { methodCases as blob } from '../expo-blob/config';
import { methodCases as brightness } from '../expo-brightness/config';
import { methodCases as brownfield } from '../expo-brownfield/config';
import { methodCases as camera } from '../expo-camera/config';
import { methodCases as clipboard } from '../expo-clipboard/config';
import { methodCases as constants } from '../expo-constants/config';
import { methodCases as crypto } from '../expo-crypto/config';
import { methodCases as domWebView } from '../expo-dom-webview/config';
import { methodCases as easClient } from '../expo-eas-client/config';
import { methodCases as glassEffect } from '../expo-glass-effect/config';
import { methodCases as haptics } from '../expo-haptics/config';
import { methodCases as imageManipulator } from '../expo-image-manipulator/config';
import { methodCases as imagePicker } from '../expo-image-picker/config';
import { methodCases as insights } from '../expo-insights/config';
import { methodCases as livePhoto } from '../expo-live-photo/config';
import { methodCases as localAuthentication } from '../expo-local-authentication/config';
import { methodCases as localization } from '../expo-localization/config';
import { methodCases as mailComposer } from '../expo-mail-composer/config';
import { methodCases as maps } from '../expo-maps/config';
import { methodCases as core } from '../expo-modules-core/config';
import { methodCases as navigationBar } from '../expo-navigation-bar/config';
import { methodCases as observe } from '../expo-observe/config';
import { methodCases as processing } from '../expo-processing/config';
import { methodCases as sharing } from '../expo-sharing/config';
import { methodCases as speech } from '../expo-speech/config';
import { methodCases as splashScreen } from '../expo-splash-screen/config';
import { methodCases as webCrypto } from '../expo-standard-web-crypto/config';
import { methodCases as symbols } from '../expo-symbols/config';
import { methodCases as expoUI } from '../expo-ui/config';
import { methodCases as updates } from '../expo-updates/config';
import { methodCases as webBrowser } from '../expo-web-browser/config';
import { methodCases as application } from '../expo-application/config';
import { methodCases as battery } from '../expo-battery/config';
import { methodCases as cellular } from '../expo-cellular/config';
import { methodCases as network } from '../expo-network/config';
import { methodCases as networkAddons } from '../expo-network-addons/config';
import { methodCases as sensors } from '../expo-sensors/config';
import { methodCases as location } from '../expo-location/config';
import { methodCases as appMetrics } from '../expo-app-metrics/config';
import { methodCases as systemUI } from '../expo-system-ui/config';
import { methodCases as orientation } from '../expo-screen-orientation/config';
import { methodCases as screenCapture } from '../expo-screen-capture/config';
import { methodCases as keepAwake } from '../expo-keep-awake/config';
import { methodCases as sqlite } from '../expo-sqlite/config';
import { methodCases as contacts } from '../expo-contacts/config';
import { methodCases as calendar } from '../expo-calendar/config';
import { methodCases as linking } from '../expo-linking/config';
import { methodCases as sms } from '../expo-sms/config';
import { methodCases as storeReview } from '../expo-store-review/config';
import { methodCases as intentLauncher } from '../expo-intent-launcher/config';
import { methodCases as taskManager } from '../expo-task-manager/config';
import { methodCases as backgroundFetch } from '../expo-background-fetch/config';
import { methodCases as backgroundTask } from '../expo-background-task/config';
import { methodCases as notifications } from '../expo-notifications/config';
import { methodCases as expoRouter } from '../expo-router/config';
import { methodCases as fileSystem } from '../expo-file-system/config';
import { methodCases as video } from '../expo-video/config';
import { methodCases as font } from '../expo-font/config';
import type { PublicItem } from './publicTypes';
import { methodCases as audio } from '../expo-audio/config';
import { methodCases as mediaLibrary } from '../expo-media-library/config';
import { methodCases as device } from '../expo-device/config';
import { methodCases as devClient } from '../expo-dev-client/config';
import { methodCases as devLauncher } from '../expo-dev-launcher/config';
import { methodCases as devMenu } from '../expo-dev-menu/config';
import { methodCases as logBox } from '../expo-log-box/config';
import { methodCases as secureStore } from '../expo-secure-store/config';
import { methodCases as trackingTransparency } from '../expo-tracking-transparency/config';

export const methodScenarios: Partial<Record<string, Readonly<Record<string, string>>>> = {
  expo,
  'expo-age-range': ageRange,
  'expo-app-integrity': appIntegrity,
  'expo-apple-authentication': appleAuth,
  'expo-asset': asset,
  'expo-auth-session': authSession,
  'expo-brownfield': brownfield,
  'expo-dev-client': devClient,
  'expo-dev-launcher': devLauncher,
  'expo-dev-menu': devMenu,
  'expo-eas-client': easClient,
  'expo-insights': insights,
  'expo-log-box': logBox,
  'expo-tracking-transparency': trackingTransparency,
  'expo-updates': updates,
  'expo-font': font,
  'expo-video': video,
  'expo-file-system': fileSystem,
  'expo-router': expoRouter,
  'expo-notifications': notifications,
  'expo-background-task': backgroundTask,
  'expo-background-fetch': backgroundFetch,
  'expo-task-manager': taskManager,
  'expo-sms': sms,
  'expo-store-review': storeReview,
  'expo-intent-launcher': intentLauncher,
  'expo-linking': linking,
  'expo-calendar': calendar,
  'expo-contacts': contacts,
  'expo-sqlite': sqlite,
  'expo-keep-awake': keepAwake,
  'expo-screen-capture': screenCapture,
  'expo-screen-orientation': orientation,
  'expo-system-ui': systemUI,
  'expo-app-metrics': appMetrics,
  'expo-location': location,
  'expo-sensors': sensors,
  'expo-network-addons': networkAddons,
  'expo-network': network,
  'expo-cellular': cellular,
  'expo-battery': battery,
  'expo-application': application,
  'expo-audio': audio,
  'expo-media-library': mediaLibrary,
  'expo-device': device,
  'expo-secure-store': secureStore,
  'expo-blob': blob,
  'expo-brightness': brightness,
  'expo-camera': camera,
  'expo-clipboard': clipboard,
  'expo-constants': constants,
  'expo-crypto': crypto,
  'expo-dom-webview': domWebView,
  'expo-glass-effect': glassEffect,
  'expo-haptics': haptics,
  'expo-image-manipulator': imageManipulator,
  'expo-image-picker': imagePicker,
  'expo-live-photo': livePhoto,
  'expo-local-authentication': localAuthentication,
  'expo-localization': localization,
  'expo-mail-composer': mailComposer,
  'expo-maps': maps,
  'expo-modules-core': core,
  'expo-navigation-bar': navigationBar,
  'expo-observe': observe,
  'expo-processing': processing,
  'expo-sharing': sharing,
  'expo-speech': speech,
  'expo-splash-screen': splashScreen,
  'expo-standard-web-crypto': webCrypto,
  'expo-symbols': symbols,
  'expo-ui': expoUI,
  'expo-web-browser': webBrowser,
};

// The declaration scanner does not expand methods on a type-only subscription.
export const clipboardSubscriptionMethod: PublicItem = {
  entry: 'expo-clipboard',
  key: 'Subscription#remove',
  kind: 'method',
  group: 28,
  sig: '() => void',
  id: 'F-28-001',
};

// Methods on type-only refs are absent from the generated declaration catalogs.
export const refMethods: Partial<Record<string, PublicItem[]>> = {
  expo: makeRefItems('expo', [
    ['EventEmitterType#addListener', '(eventName, listener) => EventSubscription'],
    ['EventEmitterType#emit', '(eventName, ...args) => void'],
    ['EventEmitterType#listenerCount', '(eventName) => number'],
    ['EventEmitterType#removeListener', '(eventName, listener) => void'],
    ['EventEmitterType#removeAllListeners', '(eventName) => void'],
    ['EventEmitterType#startObserving', '(eventName) => void'],
    ['EventEmitterType#stopObserving', '(eventName) => void'],
    ['SharedObjectType#release', '() => void'],
  ]),
  'expo-media-library': makeRefItems('expo-media-library', [
    ['EventSubscription#remove', '() => void'],
  ]),
  'expo-battery': makeRefItems('expo-battery', [
    ['Subscription#remove', '() => void'],
  ]),
  'expo-network': makeRefItems('expo-network', [
    ['EventSubscription#remove', '() => void'],
  ]),
  'expo-sensors': makeRefItems('expo-sensors', [
    ['Subscription#remove', '() => void'],
  ]),
  'expo-location': makeRefItems('expo-location', [
    ['LocationSubscription#remove', '() => void'],
  ]),
  'expo-screen-capture': makeRefItems('expo-screen-capture', [
    ['Subscription#remove', '() => void'],
  ]),
  'expo-router': makeRefItems('expo-router', [
    ['StackRouter', '(options) => Router'],
    ['TabRouter', '(options) => Router'],
  ]),
  'expo-dom-webview': makeRefItems('@expo/dom-webview', [
    ['DomWebViewRef#injectJavaScript', '(script: string) => void'],
    ['DomWebViewRef#reload', '() => void'],
    ['DomWebViewRef#scrollTo', '(options: { x?: number; y?: number; animated?: boolean }) => void'],
  ]),
  'expo-live-photo': makeRefItems('expo-live-photo', [
    ['LivePhotoViewType#startPlayback', '(playbackStyle?: PlaybackStyle) => void'],
    ['LivePhotoViewType#stopPlayback', '() => void'],
  ]),
  'expo-maps': makeRefItems('expo-maps', [
    ['AppleMaps.MapView#setCameraPosition', '(config?: CameraPosition) => void'],
    ['AppleMaps.MapView#openLookAroundAsync', '(coordinates: Coordinates) => Promise<void>'],
    [
      'AppleMaps.MapView#selectMarker',
      '(id?: string, options?: { zoom?: number; moveCamera?: boolean }) => void',
    ],
    [
      'AppleMaps.MapView#selectAnnotation',
      '(id?: string, options?: { zoom?: number; moveCamera?: boolean }) => void',
    ],
    ['GoogleMaps.MapView#setCameraPosition', '(config?: SetCameraPositionConfig) => void'],
    [
      'GoogleMaps.MapView#selectMarker',
      '(id?: string, options?: { zoom?: number; moveCamera?: boolean }) => Promise<void>',
    ],
  ]),
  'expo-ui': makeRefItems('@expo/ui', [
    ['TextInputRef#focus', '() => void'],
    ['TextInputRef#blur', '() => void'],
    ['TextInputRef#clear', '() => void'],
    ['TextInputRef#isFocused', '() => boolean'],
    ['TextInputRef#setSelection', '(start: number, end: number) => Promise<void>'],
  ]),
};

function makeRefItems(entry: string, specs: [string, string][]): PublicItem[] {
  return specs.map(([key, sig], index) => ({
    entry,
    key,
    sig,
    kind: 'method',
    group: 28,
    id: 'F-28-' + String(index + 1).padStart(3, '0'),
  }));
}
