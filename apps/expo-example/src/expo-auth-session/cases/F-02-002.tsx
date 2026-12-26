import * as AuthSession from 'expo-auth-session';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as Google from 'expo-auth-session/providers/google';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'useAuthRequest 成功初始化 AuthRequest，Google / Facebook Provider discovery 端点完整且相关 Hooks / dismiss 已导出。';

const LOCAL_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://auth.example.com/authorize',
  tokenEndpoint: 'https://auth.example.com/token',
};

export default function TestCase() {
  const redirectUri = AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'hook' });
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    { clientId: 'demo-client', redirectUri },
    LOCAL_DISCOVERY
  );
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(typeof promptAsync === 'function', 'promptAsync 不是函数。');
    assertResult(typeof AuthSession.dismiss === 'function', 'dismiss 未导出。');
    assertResult(
      typeof AuthSession.useLoadedAuthRequest === 'function' &&
        typeof AuthSession.useAuthRequestResult === 'function' &&
        typeof AuthSession.useAutoDiscovery === 'function',
      '基础 AuthSession Hooks 缺失。'
    );
    assertResult(
      typeof Google.useAuthRequest === 'function' &&
        typeof Google.useIdTokenAuthRequest === 'function' &&
        typeof Google.discovery.authorizationEndpoint === 'string',
      'Google Provider 导出不完整。'
    );
    assertResult(
      typeof Facebook.useAuthRequest === 'function' &&
        typeof Facebook.discovery.authorizationEndpoint === 'string',
      'Facebook Provider 导出不完整。'
    );
    return [
      `requestReady=${String(request !== null)}`,
      `response=${response ? response.type : 'null'}`,
      `googleEndpoint=${Google.discovery.authorizationEndpoint}`,
      `facebookEndpoint=${Facebook.discovery.authorizationEndpoint}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；仅验证 Hook 状态就绪与 Provider 端点配置，不会发起第三方登录。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 观察上方 Hook 就绪状态。'}</Text>
          <Text style={styles.text}>{'2. 点击「验证 Hooks 与 Provider 导出」。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Auth Hooks 与 Google / Facebook Provider">
        <DataRow label="useAuthRequest 就绪" value={request ? '已就绪' : '初始化中'} />
        <ActionButton
          label="验证 Hooks 与 Provider 导出"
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
