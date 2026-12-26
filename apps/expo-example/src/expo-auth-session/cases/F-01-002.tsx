import * as AuthSession from 'expo-auth-session';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'AuthRequest 成功生成 PKCE S256 授权 URL，parseReturnUrl 正确识别 success 与 error 回跳，错误类字段完整。';

const LOCAL_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://auth.example.com/authorize',
  tokenEndpoint: 'https://auth.example.com/token',
  revocationEndpoint: 'https://auth.example.com/revoke',
};

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const redirectUri = AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'oauth' });
    const req = new AuthSession.AuthRequest({
      clientId: 'demo-client',
      redirectUri,
      scopes: ['openid', 'profile'],
      responseType: AuthSession.ResponseType.Code,
      codeChallengeMethod: AuthSession.CodeChallengeMethod.S256,
      prompt: AuthSession.Prompt.SelectAccount,
      usePKCE: true,
    });
    const config = await req.getAuthRequestConfigAsync();
    assertResult(config.clientId === 'demo-client', 'AuthRequest 配置丢失 clientId。');
    const authUrl = await req.makeAuthUrlAsync(LOCAL_DISCOVERY);
    assertResult(
      authUrl.startsWith('https://auth.example.com/authorize?') &&
        authUrl.includes('code_challenge=') &&
        authUrl.includes('code_challenge_method=S256'),
      `授权 URL 缺少 PKCE 参数：${authUrl}`
    );
    const parsedSuccess = req.parseReturnUrl(`${redirectUri}?code=test123&state=${req.state}`);
    assertResult(
      parsedSuccess.type === 'success' && parsedSuccess.params.code === 'test123',
      `成功回跳解析异常：${JSON.stringify(parsedSuccess)}`
    );
    const parsedError = req.parseReturnUrl(
      `${redirectUri}?error=access_denied&state=${req.state}`
    );
    assertResult(parsedError.type === 'error', `错误回跳解析异常：${JSON.stringify(parsedError)}`);
    const err = new AuthSession.AuthError({ error: 'access_denied' });
    const resErr = new AuthSession.ResponseError({ error: 'invalid_request' }, 'auth');
    const tokErr = new AuthSession.TokenError({ error: 'invalid_grant' });
    assertResult(
      err instanceof Error && resErr instanceof Error && tokErr instanceof Error,
      'AuthError / ResponseError / TokenError 继承异常。'
    );
    return [
      `authUrl=${authUrl.slice(0, 96)}...`,
      `parseSuccess.type=${parsedSuccess.type}, code=${parsedSuccess.params.code}`,
      `parseError.type=${parsedError.type}`,
      `errorClasses=AuthError/ResponseError/TokenError ok`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，使用本地示例 Discovery 文档。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 AuthRequest 与回跳解析」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 PKCE URL 与回跳解析结果。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="AuthRequest PKCE、授权链接与回跳解析">
        <ActionButton
          label="验证 AuthRequest 与回跳解析"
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
