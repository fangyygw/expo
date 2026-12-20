import { Linking } from 'react-native';
import ExpoLinking from './ExpoLinking';
// RNAbility also emits a DeviceEventEmitter "url" event. Use only the Expo
// channel so one Want cannot cause a second navigation or restore a cleared URL.
export default {
    addEventListener(type, listener) {
        if (type !== 'url')
            throw new Error('Expected the url event.');
        return ExpoLinking.addListener('onURLReceived', listener);
    },
    async getInitialURL() {
        return ExpoLinking.getLinkingURL();
    },
    async openURL(url) {
        // The RNOH native method resolves void after startAbility succeeds.
        await Linking.openURL(url);
        return true;
    },
    async canOpenURL(url) {
        // HarmonyOS keeps inbound app schemes in ability skills instead of outbound
        // querySchemes, so check our own ability skills before bundleManager.canOpenLink.
        if (ExpoLinking.canOpenOwnURL?.(url)) {
            return true;
        }
        try {
            return await Linking.canOpenURL(url);
        }
        catch (error) {
            if (error instanceof Error && error.message.includes('querySchemes')) {
                throw error;
            }
            return false;
        }
    },
    openSettings: () => Linking.openSettings(),
};
//# sourceMappingURL=RNLinking.harmony.js.map