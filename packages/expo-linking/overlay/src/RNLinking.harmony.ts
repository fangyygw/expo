import { Linking } from 'react-native';

import ExpoLinking from './ExpoLinking';
import type { URLListener } from './Linking.types';

// RNAbility also emits a DeviceEventEmitter "url" event. Use only the Expo
// channel so one Want cannot cause a second navigation or restore a cleared URL.
export default {
  addEventListener(type: 'url', listener: URLListener): { remove(): void } {
    if (type !== 'url') throw new Error('Expected the url event.');
    return ExpoLinking.addListener('onURLReceived', listener);
  },

  async getInitialURL(): Promise<string | null> {
    return ExpoLinking.getLinkingURL();
  },

  async openURL(url: string): Promise<true> {
    // The RNOH native method resolves void after startAbility succeeds.
    await Linking.openURL(url);
    return true;
  },

  async canOpenURL(url: string): Promise<boolean> {
    // HarmonyOS keeps inbound app schemes in ability skills instead of outbound
    // querySchemes, so check our own ability skills before bundleManager.canOpenLink.
    if (ExpoLinking.canOpenOwnURL?.(url)) {
      return true;
    }
    try {
      return await Linking.canOpenURL(url);
    } catch (error) {
      if (error instanceof Error && error.message.includes('querySchemes')) {
        throw error;
      }
      return false;
    }
  },
  openSettings: () => Linking.openSettings(),
};
