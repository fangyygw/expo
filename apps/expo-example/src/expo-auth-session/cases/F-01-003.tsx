import * as AuthSession from 'expo-auth-session';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'TokenResponse 正确判断新鲜度与刷新需求；各类 Token / Revoke Request 的 getHeaders、getQueryBody 与 getRequestConfig 结构一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const fresh = AuthSession.TokenResponse.fromQueryParams({
      access_token: 'demo-token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'demo-refresh',
    } as unknown as Record<string, string>);
    assertResult(AuthSession.TokenResponse.isTokenFresh(fresh), '新鲜令牌被误判为过期。');
    assertResult(!fresh.shouldRefresh(), '新鲜令牌不应触发 shouldRefresh。');
    assertResult(
      fresh.getRequestConfig().accessToken === 'demo-token',
      'TokenResponse#getRequestConfig 返回异常。'
    );

    const accessReq = new AuthSession.AccessTokenRequest({
      clientId: 'demo-client',
      code: 'demo-code',
      redirectUri: 'expoexample://callback',
    });
    const refreshReq = new AuthSession.RefreshTokenRequest({
      clientId: 'demo-client',
      refreshToken: 'demo-refresh',
    });
    const revokeReq = new AuthSession.RevokeTokenRequest({
      clientId: 'demo-client',
      token: 'demo-token',
      tokenTypeHint: AuthSession.TokenTypeHint.AccessToken,
    });
    const tokenReq = new AuthSession.TokenRequest(
      { clientId: 'demo-client' },
      AuthSession.GrantType.ClientCredentials
    );
    const accessBody = accessReq.getQueryBody();
    const refreshBody = refreshReq.getQueryBody();
    const revokeBody = revokeReq.getQueryBody();
    const tokenBody = tokenReq.getQueryBody();
    assertResult(
      accessBody.grant_type === AuthSession.GrantType.AuthorizationCode &&
        refreshBody.refresh_token === 'demo-refresh' &&
        revokeBody.token === 'demo-token' &&
        tokenBody.client_id === 'demo-client',
      '请求查询体字段缺失。'
    );
    assertResult(
      typeof accessReq.getHeaders() === 'object' &&
        typeof refreshReq.getRequestConfig() === 'object' &&
        typeof revokeReq.getHeaders() === 'object' &&
        typeof tokenReq.getHeaders() === 'object',
      '请求头或配置对象返回异常。'
    );
    return [
      `isTokenFresh=true, shouldRefresh=${String(fresh.shouldRefresh())}`,
      `accessBody=${JSON.stringify(accessBody)}`,
      `refreshBody=${JSON.stringify(refreshBody)}`,
      `revokeBody=${JSON.stringify(revokeBody)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用，纯本地构造与断言，不发网络请求。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证令牌与请求报文」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的令牌新鲜度与请求体字段。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="TokenResponse 新鲜度与请求报文契约">
        <ActionButton
          label="验证令牌与请求报文"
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
