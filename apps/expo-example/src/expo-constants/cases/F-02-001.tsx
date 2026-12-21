import Constants from 'expo-constants';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { SpecPanel, StepLog, describeValue } from '../caseKit';

const PREVIEW_FONT_COUNT = 4;
const expected =
  'deviceName 为非空字符串或 undefined；systemVersion 在 HarmonyOS 为正整数 API 版本、Android 为非空系统版本字符串（Build.VERSION.RELEASE）、iOS 为 undefined；statusBarHeight 为有限非负数且与色条高度和真实状态栏一致；systemFonts 为非空字符串数组，字体预览可正常渲染。';

export default function DeviceInfoCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const [barHeight, setBarHeight] = useState<number>();
  const [previewFonts, setPreviewFonts] = useState<string[]>([]);
  const running = state.phase === 'running';
  const isHarmony = String(Platform.OS) === 'harmony';

  function verify() {
    setLogs([]);
    setBarHeight(undefined);
    setPreviewFonts([]);
    void run(async () => {
      const steps: string[] = [];
      const push = (line: string) => {
        steps.push(line);
        setLogs([...steps]);
      };

      // 1. deviceName
      const deviceName = Constants.deviceName;
      assertResult(
        deviceName === undefined || (typeof deviceName === 'string' && deviceName.trim().length > 0),
        'deviceName 应为非空字符串或 undefined。'
      );
      push('1. deviceName=' + describeValue(deviceName));

      // 2. systemVersion
      const systemVersion: unknown = Constants.systemVersion;
      if (isHarmony) {
        assertResult(
          typeof systemVersion === 'number' && Number.isInteger(systemVersion) && systemVersion > 0,
          'HarmonyOS 下 systemVersion 应为正整数 API 版本。'
        );
      } else if (Platform.OS === 'android') {
        assertResult(
          (typeof systemVersion === 'string' && systemVersion.trim().length > 0) ||
            typeof systemVersion === 'number',
          'Android 下 systemVersion 应为非空字符串或数字。'
        );
      } else {
        assertResult(
          systemVersion === undefined ||
            typeof systemVersion === 'number' ||
            typeof systemVersion === 'string',
          'systemVersion 类型异常。'
        );
      }
      push('2. systemVersion=' + describeValue(systemVersion));

      // 3. statusBarHeight
      const statusBarHeight = Constants.statusBarHeight;
      assertResult(
        typeof statusBarHeight === 'number' && Number.isFinite(statusBarHeight) && statusBarHeight >= 0,
        'statusBarHeight 应为有限非负数。'
      );
      setBarHeight(statusBarHeight);
      push('3. statusBarHeight=' + String(statusBarHeight) + (isHarmony ? ' vp' : ''));

      // 4. systemFonts
      const fonts = Constants.systemFonts;
      assertResult(Array.isArray(fonts), 'systemFonts 应为数组。');
      assertResult(
        fonts.every((item) => typeof item === 'string' && item.length > 0),
        'systemFonts 中存在非字符串或空字符串。'
      );
      if (isHarmony) {
        assertResult(fonts.length > 0, 'HarmonyOS 下 systemFonts 不应为空。');
        assertResult(new Set(fonts).size === fonts.length, 'systemFonts 存在重复项。');
        const sorted = [...fonts].sort();
        assertResult(
          sorted.every((item, index) => item === fonts[index]),
          'systemFonts 未按升序排列。'
        );
      }
      setPreviewFonts(fonts.slice(0, PREVIEW_FONT_COUNT));
      push(
        '4. systemFonts.length=' +
          String(fonts.length) +
          ', 前 ' +
          String(Math.min(PREVIEW_FONT_COUNT, fonts.length)) +
          ' 项=' +
          describeValue(fonts.slice(0, PREVIEW_FONT_COUNT))
      );

      return steps.join('\n');
    });
  }

  return (
    <>
      <SpecPanel
        preconditions="在真机上打开 expo-example，保持系统状态栏可见。"
        steps={[
          '点击「读取设备与系统信息」。',
          '核对步骤日志中 deviceName、systemVersion 与系统设置中的设备名称/API 版本一致。',
          '对比下方蓝色色条高度与屏幕顶部状态栏高度是否大致相同。',
          '检查字体预览行可正常显示，然后人工确认结果。',
        ]}
        expected={expected}
      />
      <Panel eyebrow="交互测试" title="设备与系统信息">
        <ActionButton label="读取设备与系统信息" disabled={running} onPress={verify} />
        <StepLog lines={logs}>
          {barHeight !== undefined ? (
            <View style={styles.barRow}>
              <View
                accessibilityLabel="status-bar-height-preview"
                style={[styles.bar, { height: Math.max(barHeight, 1) }]}
              />
              <Text style={styles.caption}>{'statusBarHeight 色条: ' + String(barHeight)}</Text>
            </View>
          ) : null}
          {previewFonts.map((family) => (
            <Text key={family} style={[styles.fontSample, { fontFamily: family }]}>
              {family + ': Expo 常量 0123'}
            </Text>
          ))}
        </StepLog>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual={true} ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  barRow: { gap: 4, marginTop: 6 },
  bar: { width: '100%', backgroundColor: palette.signal, borderRadius: 2 },
  caption: { color: '#4B5563', fontSize: 12 },
  fontSample: { color: palette.text, fontSize: 14, lineHeight: 22 },
});
