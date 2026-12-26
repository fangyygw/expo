import { requireNativeModule } from 'expo-modules-core';
import { Alert } from 'react-native';
const bridge = requireNativeModule('ExpoLogBox');
export const isEnabled = () => bridge.isEnabled();
export function show(message) {
  bridge.show(message);
  Alert.alert('Expo LogBox', message);
}
export function addMessageListener(listener) {
  return bridge.addListener('message', listener);
}
