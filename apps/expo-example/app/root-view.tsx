import { Stack } from 'expo-router';
import { Platform } from 'react-native';

import { RootWindowObservation } from '../src/expo-system-ui/RootWindowObservation';

export default function RootViewScreen() {
  if (String(Platform.OS) === 'harmony') return null;

  return (
    <>
      <Stack.Screen
        options={{ contentStyle: { backgroundColor: 'transparent' }, title: '根窗口观察窗' }}
      />
      <RootWindowObservation />
    </>
  );
}
