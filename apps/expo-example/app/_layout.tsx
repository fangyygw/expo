/*!
 * @expo-rnoh-copyright
 *
 * Copyright 2026-present, Baoshuo <i@baoshuo.ren> ( https://baoshuo.ren ).
 * Released under MIT license. https://github.com/renbaoshuo/expo-harmony
 */

import AntDesign from '@expo/vector-icons/AntDesign';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { LogBox, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { palette } from '../src/ui';

// 静音 LogBox 通知条:任何警告都会在视口底部弹 logbox_notification 覆盖条
// (真机实证 [30,2516][1286,2659]),吞掉落在底部的 tap——e2e 滚到视口下沿的
// 目标(卡片/RUN 按钮)会被它吃掉且无任何外部症状。demo 是测试载体,取确定性;
// 警告仍可在 Metro 控制台/hilog 查看。
LogBox.ignoreAllLogs();

void SplashScreen.preventAutoHideAsync().catch(() => false);
void SystemUI.setBackgroundColorAsync(palette.canvas).catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({...AntDesign.font,AntDesign:AntDesign.font.anticon});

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
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: palette.canvas },
              headerBackButtonDisplayMode: 'minimal',
              headerShadowVisible: false,
              headerStyle: { backgroundColor: palette.surface },
              headerTintColor: palette.signal,
              headerTitleStyle: { color: palette.text, fontWeight: '700' },
              statusBarBackgroundColor: String(Platform.OS) === 'harmony' ? palette.canvas : undefined,
              statusBarStyle: 'dark',
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="nav-tabs" options={{ title: '顶部标签' }} />
            <Stack.Screen name="nav-split" options={{ title: '分栏导航' }} />
            <Stack.Screen name="module/[module]" options={{ title: '模块' }} />
          </Stack>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
