import * as AppIntegrity from '@expo/app-integrity';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 支持 App Attest 的真机可生成非空 keyId（attestKeyAsync / generateAssertionAsync 需服务端挑战值）；其他平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 iOS App Attest（generateKeyAsync / attestKeyAsync / generateAssertionAsync 仅 iOS 支持）。`
      );
    }
    if (!AppIntegrity.isSupported) {
      throw new CaseConditionError('当前 iOS 设备或模拟器不支持 App Attest（isSupported=false）。');
    }
    const keyId = await AppIntegrity.generateKeyAsync();
    assertResult(typeof keyId === 'string' && keyId.length > 0, 'generateKeyAsync 未返回有效 keyId。');
    return `App Attest keyId 已生成（长度=${keyId.length}）；attestKeyAsync 与 generateAssertionAsync 需服务端下发 challenge 才能继续验证。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'仅支持 App Attest 的 iOS 真机；Android / HarmonyOS 等其他平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 iOS App Attest 密钥」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 keyId 长度或平台条件不满足说明。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="iOS App Attest 密钥与断言">
        <ActionButton
          label="验证 iOS App Attest 密钥"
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
