import { Stack } from 'expo-router';

import { RouterLabProvider } from '../../src/expo-router/routerLab';

export default function RouterLabLayout() {
  return (
    <RouterLabProvider>
      <Stack>
        <Stack.Screen name="[step]" dangerouslySingular options={{ title: '路由测试栈' }} />
        <Stack.Screen name="loader" options={{ title: 'Loader 样例' }} />
      </Stack>
    </RouterLabProvider>
  );
}
