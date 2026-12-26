import * as AuthSession from 'expo-auth-session';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '回调地址包含指定 scheme 与路径，getCurrentTimeInSeconds 返回正整数秒级时间戳，issuerWithWellKnownUrl 拼接正确。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const uri = AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'callback' });
    assertResult(
      uri.startsWith('expoexample://') && uri.endsWith('/callback'),
      `makeRedirectUri 返回异常：${uri}`
    );
    let redirectUrlLog = '';
    try {
      const redirectUrl = AuthSession.getRedirectUrl('auth');
      assertResult(typeof redirectUrl === 'string' && redirectUrl.length > 0, 'getRedirectUrl 为空。');
      redirectUrlLog = `getRedirectUrl=${redirectUrl}`;
    } catch (error) {
      if (/project full name is not defined|AuthSession proxy/i.test(String(error))) {
        redirectUrlLog = 'getRedirectUrl=已按上游裸工程预期拒绝代理地址（无 owner/fullName）';
      } else {
        throw error;
      }
    }
    const defaultReturn = AuthSession.getDefaultReturnUrl();
    assertResult(
      typeof defaultReturn === 'string' && defaultReturn.length > 0,
      'getDefaultReturnUrl 为空。'
    );
    const nowSec = AuthSession.getCurrentTimeInSeconds();
    assertResult(
      Number.isInteger(nowSec) && Math.abs(nowSec - Math.floor(Date.now() / 1000)) <= 5,
      `时间戳异常：${nowSec}`
    );
    const wellKnown = AuthSession.issuerWithWellKnownUrl('https://accounts.example.com');
    assertResult(
      wellKnown === 'https://accounts.example.com/.well-known/openid-configuration',
      `well-known 地址不符：${wellKnown}`
    );
    return [
      `makeRedirectUri=${uri}`,
      redirectUrlLog,
      `getDefaultReturnUrl=${defaultReturn}`,
      `getCurrentTimeInSeconds=${nowSec}`,
      `issuerWithWellKnownUrl=${wellKnown}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，纯本地计算无需联网。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证回调地址与工具函数」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 中的 URI、时间戳和 well-known 地址。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="回调地址、时间戳与 Discovery 地址">
        <ActionButton
          label="验证回调地址与工具函数"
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
