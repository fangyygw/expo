import { requireOptionalNativeModule } from 'expo-modules-core';
import * as API from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { useCaseResult } from '../../registry';
import { DataRow, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '鸿蒙端 Color.android.material / Color.android.dynamic 及原生 ExpoRouter 模块返回合法 #RRGGBB 主题色且亮暗色有差异；iOS/Android 专属 PlatformColor（Color.ios / Color.android.attr）安全返回 null。';

const SWATCH_KEYS = [
  'primary',
  'secondary',
  'tertiary',
  'surface',
  'surfaceContainer',
  'error',
] as const;

type NativeRouterModule = {
  Material3Color?: (name: string, scheme: string) => string | null;
  Material3DynamicColor?: (name: string, scheme: string) => string | null;
};

export default function TestCase() {
  const { state, run } = useCaseResult();
  const colorScheme = useColorScheme();
  const [logs, setLogs] = useState<string[]>([]);

  const swatches = SWATCH_KEYS.map((key) => ({
    key,
    staticColor: API.Color.android.material[key] as string | null,
    dynamicColor: API.Color.android.dynamic[key] as string | null,
  }));

  async function verify() {
    const stepLogs: string[] = [];
    const hexRe = /^#[0-9a-fA-F]{6}$/;

    stepLogs.push(`[1] 当前平台=${Platform.OS}，系统主题=${colorScheme ?? 'unspecified'}`);

    if (Platform.OS === 'ios') {
      assertResult(
        API.Color.android.material.primary === null,
        `iOS 端 Color.android.material.primary 应为 null，实际=${String(API.Color.android.material.primary)}`
      );
      assertResult(
        API.Color.android.dynamic.primary === null,
        `iOS 端 Color.android.dynamic.primary 应为 null，实际=${String(API.Color.android.dynamic.primary)}`
      );
      assertResult(
        API.Color.ios.label != null,
        `iOS 端 Color.ios.label 应可用，实际=${String(API.Color.ios.label)}`
      );
      stepLogs.push(
        '[2] iOS 端 Color.android.material / Color.android.dynamic 按设计返回 null（Material3 色板为 Android/Harmony 专属），Color.ios.label 已启用'
      );
      setLogs(stepLogs);
      return formatStepLog(stepLogs);
    }

    for (const item of swatches) {
      assertResult(
        typeof item.staticColor === 'string' && hexRe.test(item.staticColor),
        `Color.android.material.${item.key} 返回非法色值：${String(item.staticColor)}`
      );
      assertResult(
        typeof item.dynamicColor === 'string' && hexRe.test(item.dynamicColor),
        `Color.android.dynamic.${item.key} 返回非法色值：${String(item.dynamicColor)}`
      );
    }
    stepLogs.push(
      `[2] 全部 ${SWATCH_KEYS.length} 个 Material3 静态/动态色值格式校验通过（primary=${String(swatches[0]?.staticColor)}）`
    );

    const nativeMod = requireOptionalNativeModule<NativeRouterModule>('ExpoRouter');
    if (String(Platform.OS) === 'harmony') {
      assertResult(nativeMod != null, '未加载到鸿蒙原生 ExpoRouter 模块。');
      const lightPrimary = nativeMod!.Material3Color?.('primary', 'light');
      const darkPrimary = nativeMod!.Material3Color?.('primary', 'dark');
      const lightSecondary = nativeMod!.Material3Color?.('secondary', 'light');
      const darkSecondary = nativeMod!.Material3Color?.('secondary', 'dark');
      const unknownColor = nativeMod!.Material3Color?.('nonExistentToken', 'light');
      assertResult(
        typeof lightPrimary === 'string' &&
          typeof darkPrimary === 'string' &&
          lightPrimary !== darkPrimary,
        `原生 primary 亮暗主题未区分：light=${String(lightPrimary)}, dark=${String(darkPrimary)}`
      );
      assertResult(
        typeof lightSecondary === 'string' &&
          typeof darkSecondary === 'string' &&
          lightSecondary !== darkSecondary,
        `原生扩展色 secondary 亮暗主题未区分：light=${String(lightSecondary)}, dark=${String(darkSecondary)}`
      );
      assertResult(unknownColor === null, `未知色值应返回 null，实际=${String(unknownColor)}`);
      stepLogs.push(
        `[3] 原生 ExpoRouter 模块亮暗对比通过：primary(${lightPrimary} / ${darkPrimary})，secondary(${lightSecondary} / ${darkSecondary})，未知色=null`
      );

      const iosLabel = API.Color.ios.label;
      const androidAttr = API.Color.android.attr.colorPrimary;
      assertResult(iosLabel === null, `鸿蒙端 Color.ios.label 应降级为 null，实际=${String(iosLabel)}`);
      assertResult(
        androidAttr === null,
        `鸿蒙端 Color.android.attr.colorPrimary 应降级为 null，实际=${String(androidAttr)}`
      );
      stepLogs.push('[4] 平台专属降级通过：Color.ios.label === null，Color.android.attr.colorPrimary === null');
    } else {
      stepLogs.push('[3] 非鸿蒙平台跳过原生 ExpoRouter 扩展色校验');
    }

    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="Color 主题色与原生 Material3 适配"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 观察「交互测试」中的色块预览，确认各 Material3 色值已正确渲染。',
        '2. 点击「校验 Color 与原生 Material3 色值」。',
        '3. 查看「执行日志」与「Result」，确认自动判定为 PASS。',
      ]}
      expected={expected}
      buttonLabel="校验 Color 与原生 Material3 色值"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
    >
      <DataRow label="当前系统外观" value={colorScheme ?? 'unspecified'} />
      <View style={styles.grid}>
        {swatches.map((item) => (
          <View key={item.key} style={styles.chip}>
            <View
              style={[
                styles.swatch,
                { backgroundColor: item.staticColor ?? '#CCCCCC' },
              ]}
            />
            <View style={styles.chipInfo}>
              <Text style={styles.chipName}>{item.key}</Text>
              <Text style={styles.chipHex}>
                静态 {item.staticColor ?? 'null'} · 动态 {item.dynamicColor ?? 'null'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </RouterCase>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  chip: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    padding: 8,
  },
  swatch: {
    borderColor: palette.lineStrong,
    borderRadius: 6,
    borderWidth: 1,
    height: 28,
    width: 28,
  },
  chipInfo: {
    flex: 1,
    gap: 2,
  },
  chipName: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
  chipHex: {
    color: palette.muted,
    fontSize: 11,
  },
});
