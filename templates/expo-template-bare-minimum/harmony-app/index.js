import { registerRootComponent } from 'expo';
import { Platform, Text, View } from 'react-native';
import { expo } from './app.json';

function App() {
  return (
    <View
      style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
      <Text style={{ fontSize: 22, color: '#132745' }}>{expo.name}</Text>
      <Text style={{ marginTop: 10, color: '#2664ad' }}>
        {String(Platform.OS) === 'harmony'
          ? 'HarmonyOS'
          : Platform.OS === 'ios'
            ? 'iOS'
            : 'Android'}{' '}
        · Expo SDK 57
      </Text>
    </View>
  );
}

registerRootComponent(App);
