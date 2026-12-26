import AntDesign from '@expo/vector-icons/AntDesign';
import { useFonts } from 'expo-font';
import { DefaultTheme, Slot, Stack, ThemeProvider, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { LogBox, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { palette } from '../src/ui';
import { SplitRoot } from '../src/expo-router/SplitRoot';
import { RootWindowObservation } from '../src/expo-system-ui/RootWindowObservation';

// 静音 LogBox 通知条:任何警告都会在视口底部弹 logbox_notification 覆盖条
// (真机实证 [30,2516][1286,2659]),吞掉落在底部的 tap——e2e 滚到视口下沿的
// 目标(卡片/RUN 按钮)会被它吃掉且无任何外部症状。demo 是测试载体,取确定性;
// 警告仍可在 Metro 控制台/hilog 查看。
LogBox.ignoreAllLogs();

void SplashScreen.preventAutoHideAsync().catch(() => false);
void SystemUI.setBackgroundColorAsync(palette.canvas).catch(() => undefined);

export default function RootLayout() {
  const pathname = usePathname();
  const router = useRouter();
  const isHarmony = String(Platform.OS) === 'harmony';
  // iOS SplitView owns the native navigation hierarchy. It accepts a Slot
  // as its parent, but cannot be presented inside another native stack.
  const useSplitSlot = Platform.OS === 'ios' && pathname === '/nav-split';
  const showWindowObservation = isHarmony && pathname === '/root-view';
  const [fontsLoaded, fontError] = useFonts({
    ...AntDesign.font,
  });

  useEffect(() => {
    if (!__DEV__) return;
    const host = globalThis as Record<string, unknown>;
    host.__expoExamplePathname = pathname;
    host.__expoExampleNavigate = (href: Parameters<typeof router.navigate>[0]) => {
      router.navigate(href);
    };
  }, [pathname, router]);

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  useEffect(() => {
    if (fontsLoaded) void SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ThemeProvider value={DefaultTheme}>
          <StatusBar style="dark" />
          {/* Harmony's Navigation paints behind a transparent route. Keep it mounted for back navigation. */}
          <View
            collapsable={false}
            importantForAccessibility={showWindowObservation ? 'no-hide-descendants' : 'auto'}
            pointerEvents={showWindowObservation ? 'none' : 'auto'}
            style={showWindowObservation ? { flex: 1, opacity: 0 } : { flex: 1 }}>
            {useSplitSlot ? (
              <SplitRoot.Provider value={true}>
                <Slot />
              </SplitRoot.Provider>
            ) : <Stack
              screenOptions={{
                contentStyle: { backgroundColor: palette.surface },
                headerBackButtonDisplayMode: 'minimal',
                headerShadowVisible: false,
                headerStyle: { backgroundColor: palette.canvas },
                headerTintColor: palette.signal,
                headerTitleStyle: { color: palette.text, fontWeight: '700' },
                statusBarTranslucent: true,
              }}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="nav-tabs" options={{ title: '顶部标签' }} />
              <Stack.Screen name="nav-split" options={{ title: '分栏导航' }} />
              <Stack.Screen name="module/[module]" options={{ title: '模块' }} />
            </Stack>}
          </View>
          {showWindowObservation && <RootWindowObservation standalone />}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
