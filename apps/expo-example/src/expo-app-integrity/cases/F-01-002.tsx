import * as AppIntegrity from '@expo/app-integrity';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '在已开通 DeviceSecurity 的 HarmonyOS 包上返回非空签名结果；未开通服务或非支持平台显示条件不满足与错误码。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const checker = (
      AppIntegrity as { checkSystemIntegrityAsync?: (nonce: string) => Promise<string> }
    ).checkSystemIntegrityAsync;
    if (typeof checker !== 'function') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）未提供 checkSystemIntegrityAsync（HarmonyOS DeviceSecurity 伴生扩展）。`
      );
    }
    const nonce = 'ZXhwby1hcHAtaW50ZWdyaXR5LWRlbW8tbm9uY2UtMjAyNg==';
    try {
      const verdict = await checker(nonce);
      assertResult(typeof verdict === 'string' && verdict.length > 0, '系统完整性检测返回为空。');
      return `checkSystemIntegrityAsync 返回长度=${verdict.length}`;
    } catch (error) {
      const code = (error as { code?: string | number })?.code;
      const message = error instanceof Error ? error.message : String(error);
      throw new CaseConditionError(
        `HarmonyOS DeviceSecurity 系统完整性检测未满足前置条件（code=${String(code ?? 'unknown')}）：${message}。需在 AppGallery Connect 开通 DeviceSecurity 并使用正式签名包测试。`
      );
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'HarmonyOS 需在 AppGallery Connect 开通 DeviceSecurityKit 并使用正式签名；未开通服务或 iOS / Android 平台会显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「执行系统完整性检测」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的签名长度或前置条件错误码说明。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="执行系统完整性检测">
        <ActionButton
          label="执行系统完整性检测"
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
