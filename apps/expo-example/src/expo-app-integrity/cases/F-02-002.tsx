import * as AppIntegrity from '@expo/app-integrity';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android 设备查询硬件证明能力并在支持时生成硬件密钥读取证书链（Play Integrity 需云项目编号）；其他平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 Android Play Integrity 与 Keystore 硬件证明（仅 Android 支持）。`
      );
    }
    const hw = await AppIntegrity.isHardwareAttestationSupportedAsync();
    assertResult(typeof hw === 'boolean', 'isHardwareAttestationSupportedAsync 未返回布尔值。');
    if (!hw) {
      throw new CaseConditionError('当前 Android 设备不支持硬件密钥证明（Play Integrity 需配置 Cloud Project Number）。');
    }
    const alias = `expo_integrity_demo_${Date.now()}`;
    await AppIntegrity.generateHardwareAttestedKeyAsync(alias, 'expo-demo-challenge');
    const chain = await AppIntegrity.getAttestationCertificateChainAsync(alias);
    assertResult(Array.isArray(chain) && chain.length > 0, '未返回有效的 X.509 证明证书链。');
    return `硬件证明密钥已生成，证书链长度=${chain.length}；Play Integrity（prepareIntegrityTokenProviderAsync / requestIntegrityCheckAsync）需配置 Google Cloud Project Number。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'仅 Android 真机（硬件证明需 Android Keystore 支持）；iOS / HarmonyOS 等其他平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 Android 证明能力」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的证书链长度或平台条件不满足说明。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Android Play Integrity 与硬件证明">
        <ActionButton
          label="验证 Android 证明能力"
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
