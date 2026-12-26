import * as AuthSession from 'expo-auth-session';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'resolveDiscoveryAsync 解析本地文档后 loadAsync 返回带 URL 的 AuthRequest；网络令牌接口均正确导出为函数。';

const LOCAL_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://auth.example.com/authorize',
  tokenEndpoint: 'https://auth.example.com/token',
  revocationEndpoint: 'https://auth.example.com/revoke',
  userInfoEndpoint: 'https://auth.example.com/userinfo',
};

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const resolved = await AuthSession.resolveDiscoveryAsync(LOCAL_DISCOVERY);
    assertResult(
      resolved.authorizationEndpoint === LOCAL_DISCOVERY.authorizationEndpoint,
      'resolveDiscoveryAsync 未保留 authorizationEndpoint。'
    );
    const loaded = await AuthSession.loadAsync(
      {
        clientId: 'demo-client',
        redirectUri: AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'callback' }),
      },
      resolved
    );
    assertResult(
      typeof loaded.url === 'string' && loaded.url.startsWith('https://auth.example.com/authorize?'),
      `loadAsync 未生成授权 URL：${String(loaded.url)}`
    );
    const fns: [string, unknown][] = [
      ['fetchDiscoveryAsync', AuthSession.fetchDiscoveryAsync],
      ['exchangeCodeAsync', AuthSession.exchangeCodeAsync],
      ['refreshAsync', AuthSession.refreshAsync],
      ['revokeAsync', AuthSession.revokeAsync],
      ['fetchUserInfoAsync', AuthSession.fetchUserInfoAsync],
      ['requestAsync', AuthSession.requestAsync],
    ];
    for (const [name, fn] of fns) {
      assertResult(typeof fn === 'function', `${name} 未导出为函数。`);
    }
    return [
      `resolved=${resolved.authorizationEndpoint}`,
      `loadAsync.url=${loaded.url.slice(0, 88)}...`,
      `exportedNetworkApis=${fns.map(([n]) => n).join(', ')}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；使用本地 Discovery 文档完成 loadAsync 与导出核对，无需真实 OAuth 凭据。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 Discovery 与 loadAsync」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的解析结果和导出的网络 API 列表。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Discovery 解析与 loadAsync 构建">
        <ActionButton
          label="验证 Discovery 与 loadAsync"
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
