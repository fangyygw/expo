import * as AuthSession from 'expo-auth-session';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'TokenResponse 正确区分新鲜/过期/无 refreshToken 状态；Access/Refresh/Revoke/Token 请求的 Basic Auth 头、查询体及基类 Request 抽象行为符合上游契约。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const now = AuthSession.getCurrentTimeInSeconds();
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

    const expiredWithRefresh = new AuthSession.TokenResponse({
      accessToken: 'expired-token',
      refreshToken: 'demo-refresh',
      issuedAt: now - 7200,
      expiresIn: 3600,
    });
    assertResult(!AuthSession.TokenResponse.isTokenFresh(expiredWithRefresh), '过期令牌被误判为新鲜。');
    assertResult(expiredWithRefresh.shouldRefresh(), '带 refreshToken 的过期令牌应返回 shouldRefresh()=true。');

    const expiredNoRefresh = new AuthSession.TokenResponse({
      accessToken: 'expired-no-refresh',
      issuedAt: now - 7200,
      expiresIn: 3600,
    });
    assertResult(!expiredNoRefresh.shouldRefresh(), '无 refreshToken 的过期令牌应返回 shouldRefresh()=false。');

    const accessReq = new AuthSession.AccessTokenRequest({
      clientId: 'demo-client',
      clientSecret: 'demo-secret',
      code: 'demo-code',
      redirectUri: 'expoexample://callback',
      extraHeaders: { Authorization: 'Bearer stale-should-be-stripped', 'X-Demo': '1' },
    });
    const refreshReq = new AuthSession.RefreshTokenRequest({
      clientId: 'demo-client',
      refreshToken: 'demo-refresh',
    });
    const revokeReq = new AuthSession.RevokeTokenRequest({
      clientId: 'demo-client',
      clientSecret: 'demo-secret',
      token: 'demo-token',
      tokenTypeHint: AuthSession.TokenTypeHint.AccessToken,
      extraHeaders: { Authorization: 'Bearer stale' },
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
        !('client_id' in accessBody) &&
        refreshBody.refresh_token === 'demo-refresh' &&
        revokeBody.token === 'demo-token' &&
        tokenBody.client_id === 'demo-client',
      '请求查询体字段不符合 RFC 6749 契约。'
    );

    const accessHeaders = accessReq.getHeaders();
    const revokeHeaders = revokeReq.getHeaders();
    assertResult(
      typeof accessHeaders.Authorization === 'string' &&
        accessHeaders.Authorization.startsWith('Basic ') &&
        accessHeaders['X-Demo'] === '1' &&
        typeof revokeHeaders.Authorization === 'string' &&
        revokeHeaders.Authorization.startsWith('Basic ') &&
        typeof refreshReq.getRequestConfig() === 'object' &&
        typeof tokenReq.getHeaders() === 'object',
      'Basic Auth 请求头生成或 extraHeaders 过滤异常。'
    );

    const baseReq = new AuthSession.Request<Record<string, string>, void>({});
    let performRejected = false;
    try {
      await baseReq.performAsync({});
    } catch (err) {
      performRejected = /performAsync must be extended/.test(String(err));
    }
    let bodyThrown = false;
    try {
      baseReq.getQueryBody();
    } catch (err) {
      bodyThrown = /getQueryBody must be extended/.test(String(err));
    }
    let cfgThrown = false;
    try {
      baseReq.getRequestConfig();
    } catch (err) {
      cfgThrown = /getRequestConfig must be extended/.test(String(err));
    }
    assertResult(performRejected && bodyThrown && cfgThrown, 'Request 基类抽象方法抛出异常不符预期。');

    return [
      `fresh: isTokenFresh=true, shouldRefresh=${String(fresh.shouldRefresh())}`,
      `expired+refresh: isTokenFresh=false, shouldRefresh=${String(expiredWithRefresh.shouldRefresh())}`,
      `expired-no-refresh: shouldRefresh=${String(expiredNoRefresh.shouldRefresh())}`,
      `accessAuthHeader=${accessHeaders.Authorization?.slice(0, 18)}...`,
      `revokeAuthHeader=${revokeHeaders.Authorization?.slice(0, 18)}...`,
      `baseRequestGuards=perform/body/config ok`,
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
          <Text style={styles.text}>{'2. 查看 Result 中的新鲜度、过期判定、Basic Auth 头及 Request 基类断言结果。'}</Text>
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
