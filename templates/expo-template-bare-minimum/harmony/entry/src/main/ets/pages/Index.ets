import { RNOHCoreContext, RNPackageContext } from '@rnoh/react-native-openharmony';
import { ExpoPackage } from '@expo-rnoh/expo-modules-core';
import { ExpoRoot } from '@expo-rnoh/expo';
import { ExpoModulesProvider } from '../ExpoModulesProvider';
import { extraPackages } from '../Extras';

function createProvider(context: RNPackageContext): ExpoPackage {
  return new ExpoModulesProvider(context);
}

@Entry
@Component
struct Index {
  onBackPress(): boolean {
    const context = AppStorage.get<RNOHCoreContext>('RNOHCoreContext');
    if (!context) return false;
    // RNOH forwards this event to React Native BackHandler. Router consumes
    // it for nested pages, then RNOH handles an unconsumed root back action.
    context.dispatchBackPress();
    return true;
  }

  build() {
    Stack() {
      ExpoRoot({ createProvider: createProvider, extraPackages: extraPackages, splashIcon: $r('app.media.app_icon') })
    }
    .width('100%')
    .height('100%')
  }
}
