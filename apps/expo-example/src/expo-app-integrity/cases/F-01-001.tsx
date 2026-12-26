import * as AppIntegrity from '@expo/app-integrity';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'isSupported 与 isHardwareAttestationSupportedAsync 均返回布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const supported = AppIntegrity.isSupported;
    const hwSupported = await AppIntegrity.isHardwareAttestationSupportedAsync();
    assertResult(typeof supported === 'boolean', 'isSupported 不是布尔值。');
    assertResult(
      typeof hwSupported === 'boolean',
      'isHardwareAttestationSupportedAsync 未返回布尔值。'
    );
    if (Platform.OS !== 'android') {
      assertResult(hwSupported === false, '非 Android 平台硬件证明支持状态应为 false。');
    }
    return [
      `platform=${Platform.OS}`,
      `isSupported=${String(supported)}`,
      `isHardwareAttestationSupportedAsync()=${String(hwSupported)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用，仅查询本地完整性服务能力，不发送网络请求。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询完整性服务能力」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的两项布尔返回值。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询完整性服务支持状态">
        <ActionButton
          label="查询完整性服务能力"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
