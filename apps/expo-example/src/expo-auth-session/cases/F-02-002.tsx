import { useMemo } from 'react';
import * as AuthSession from 'expo-auth-session';
import * as Facebook from 'expo-auth-session/providers/facebook';
import * as Google from 'expo-auth-session/providers/google';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '全部基础 Hooks（useAuthRequest/useAutoDiscovery/useLoadedAuthRequest/useAuthRequestResult）与 Google/Facebook Provider Hooks 均完成真实挂载初始化并生成正确的授权 URL。';

const LOCAL_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://auth.example.com/authorize',
  tokenEndpoint: 'https://auth.example.com/token',
};

export default function TestCase() {
  const redirectUri = useMemo(
    () => AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'hook' }),
    []
  );
  const baseConfig = useMemo(
    () => ({ clientId: 'demo-client', redirectUri }),
    [redirectUri]
  );
  const googleConfig = useMemo(
    () => ({ clientId: 'demo-google-client', redirectUri }),
    [redirectUri]
  );
  const googleIdConfig = useMemo(
    () => ({ clientId: 'demo-google-id-client', redirectUri }),
    [redirectUri]
  );
  const facebookConfig = useMemo(
    () => ({ clientId: '1234567890', redirectUri }),
    [redirectUri]
  );

  const [request, response, promptAsync] = AuthSession.useAuthRequest(baseConfig, LOCAL_DISCOVERY);
  const autoDiscovery = AuthSession.useAutoDiscovery(LOCAL_DISCOVERY);
  const loadedReq = AuthSession.useLoadedAuthRequest(
    baseConfig,
    LOCAL_DISCOVERY,
    AuthSession.AuthRequest
  );
  const [loadedResult, loadedPromptAsync] = AuthSession.useAuthRequestResult(
    loadedReq,
    LOCAL_DISCOVERY
  );
  const [googleReq, , googlePromptAsync] = Google.useAuthRequest(googleConfig);
  const [googleIdReq, , googleIdPromptAsync] = Google.useIdTokenAuthRequest(googleIdConfig);
  const [facebookReq, , facebookPromptAsync] = Facebook.useAuthRequest(facebookConfig);

  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      request !== null && typeof request.url === 'string' && request.url.includes('client_id=demo-client'),
      `useAuthRequest 未初始化或 URL 异常：${String(request?.url)}`
    );
    assertResult(typeof promptAsync === 'function', 'promptAsync 不是函数。');
    assertResult(
      autoDiscovery?.authorizationEndpoint === LOCAL_DISCOVERY.authorizationEndpoint,
      `useAutoDiscovery 返回异常：${JSON.stringify(autoDiscovery)}`
    );
    assertResult(
      loadedReq !== null && typeof loadedReq.url === 'string' && typeof loadedPromptAsync === 'function',
      'useLoadedAuthRequest / useAuthRequestResult 未就绪。'
    );
    assertResult(
      googleReq !== null &&
        typeof googleReq.url === 'string' &&
        googleReq.url.includes('client_id=demo-google-client') &&
        typeof googlePromptAsync === 'function',
      `Google.useAuthRequest 初始化异常（检查 clientId overlay）：${String(googleReq?.url)}`
    );
    assertResult(
      googleIdReq !== null &&
        typeof googleIdReq.url === 'string' &&
        googleIdReq.url.includes('client_id=demo-google-id-client') &&
        typeof googleIdPromptAsync === 'function',
      `Google.useIdTokenAuthRequest 初始化异常：${String(googleIdReq?.url)}`
    );
    assertResult(
      facebookReq !== null &&
        typeof facebookReq.url === 'string' &&
        facebookReq.url.includes('client_id=1234567890') &&
        facebookReq.url.includes('auth_nonce=') &&
        typeof facebookPromptAsync === 'function',
      `Facebook.useAuthRequest 初始化异常（检查 clientId overlay / auth_nonce）：${String(facebookReq?.url)}`
    );

    return [
      `useAuthRequest=${request.url.slice(0, 72)}...`,
      `useAutoDiscovery=${autoDiscovery?.authorizationEndpoint}`,
      `useLoadedAuthRequest=ready, loadedResult=${loadedResult ? loadedResult.type : 'null'}`,
      `google.clientId=${googleReq.clientId}, responseType=${googleReq.responseType}`,
      `googleId.clientId=${googleIdReq.clientId}`,
      `facebook.clientId=${facebookReq.clientId}, hasAuthNonce=${String(facebookReq.url.includes('auth_nonce='))}`,
      `response=${response ? response.type : 'null'}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；真实挂载全部基础 Hooks 与 Google / Facebook Provider Hooks（含鸿蒙 clientId overlay），不会拉起第三方登录。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 等待上方所有 Hook 状态变为「已就绪」。'}</Text>
          <Text style={styles.text}>{'2. 点击「验证 Hooks 与 Provider 初始化结果」。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Auth Hooks 与 Google / Facebook Provider">
        <DataRow label="useAuthRequest" value={request ? '已就绪' : '初始化中'} />
        <DataRow label="useAutoDiscovery" value={autoDiscovery ? '已就绪' : '初始化中'} />
        <DataRow label="useLoadedAuthRequest" value={loadedReq ? '已就绪' : '初始化中'} />
        <DataRow label="Google.useAuthRequest" value={googleReq ? '已就绪' : '初始化中'} />
        <DataRow label="Google.useIdTokenAuthRequest" value={googleIdReq ? '已就绪' : '初始化中'} />
        <DataRow label="Facebook.useAuthRequest" value={facebookReq ? '已就绪' : '初始化中'} />
        <ActionButton
          label="验证 Hooks 与 Provider 初始化结果"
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
