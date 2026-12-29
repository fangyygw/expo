import { useState } from 'react';
import * as AuthSession from 'expo-auth-session';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'resolveDiscoveryAsync 解析本地文档后 loadAsync 返回带 URL 的 AuthRequest；缺少端点时各网络接口按上游抛出参数错误；支持可选在线 OIDC Discovery 拉取。';

const ONLINE_ISSUERS = [
  { label: 'Huawei OIDC', issuer: 'https://oauth-login.cloud.huawei.com' },
  { label: 'Apple OIDC', issuer: 'https://appleid.apple.com' },
  { label: 'Microsoft OIDC', issuer: 'https://login.microsoftonline.com/common/v2.0' },
] as const;

const LOCAL_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://auth.example.com/authorize',
  tokenEndpoint: 'https://auth.example.com/token',
  revocationEndpoint: 'https://auth.example.com/revoke',
  userInfoEndpoint: 'https://auth.example.com/userinfo',
};

async function expectReject(label: string, fn: () => Promise<unknown> | unknown, pattern: RegExp) {
  let matched = false;
  let actual = '未抛错';
  try {
    await fn();
  } catch (err) {
    actual = err instanceof Error ? err.message : String(err);
    matched = pattern.test(actual);
  }
  assertResult(matched, `${label} 校验异常：${actual}`);
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [selectedIssuer, setSelectedIssuer] = useState<string>(ONLINE_ISSUERS[0].issuer);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineLog, setOnlineLog] = useState<string | null>(null);
  const [onlineOk, setOnlineOk] = useState<boolean | null>(null);

  async function verify() {
    const resolved = await AuthSession.resolveDiscoveryAsync(LOCAL_DISCOVERY);
    assertResult(
      resolved.authorizationEndpoint === LOCAL_DISCOVERY.authorizationEndpoint,
      'resolveDiscoveryAsync 未保留 authorizationEndpoint。'
    );
    const redirectUri = AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'callback' });
    const loaded = await AuthSession.loadAsync(
      { clientId: 'demo-client', redirectUri },
      resolved
    );
    assertResult(
      typeof loaded.url === 'string' && loaded.url.startsWith('https://auth.example.com/authorize?'),
      `loadAsync 未生成授权 URL：${String(loaded.url)}`
    );

    await expectReject(
      'exchangeCodeAsync 缺少 tokenEndpoint',
      () =>
        AuthSession.exchangeCodeAsync(
          { clientId: 'demo-client', code: 'demo-code', redirectUri },
          {}
        ),
      /tokenEndpoint/i
    );
    await expectReject(
      'refreshAsync 缺少 tokenEndpoint',
      () =>
        AuthSession.refreshAsync(
          { clientId: 'demo-client', refreshToken: 'demo-refresh' },
          {}
        ),
      /tokenEndpoint/i
    );
    await expectReject(
      'revokeAsync 缺少 revocationEndpoint',
      () => AuthSession.revokeAsync({ token: 'demo-token' }, {}),
      /revocationEndpoint/i
    );
    await expectReject(
      'fetchUserInfoAsync 缺少 userInfoEndpoint',
      () => AuthSession.fetchUserInfoAsync({ accessToken: 'demo-token' }, {}),
      /User info endpoint/i
    );
    const tokenResp = new AuthSession.TokenResponse({
      accessToken: 'demo-token',
      refreshToken: 'demo-refresh',
    });
    await expectReject(
      'TokenResponse#refreshAsync 缺少 tokenEndpoint',
      () => tokenResp.refreshAsync({ clientId: 'demo-client' }, {}),
      /tokenEndpoint/i
    );

    assertResult(typeof AuthSession.fetchDiscoveryAsync === 'function', 'fetchDiscoveryAsync 未导出为函数。');
    assertResult(typeof AuthSession.requestAsync === 'function', 'requestAsync 未导出为函数。');

    return [
      `resolved=${resolved.authorizationEndpoint}`,
      `loadAsync.url=${loaded.url.slice(0, 88)}...`,
      'missingEndpointGuards=exchange/refresh/revoke/userInfo/tokenRefresh ok',
      'fetchDiscoveryAsync/requestAsync=function ok',
    ].join('\n');
  }

  async function verifyOnlineDiscovery() {
    if (onlineLoading) return;
    setOnlineLoading(true);
    setOnlineOk(null);
    setOnlineLog(`正在请求 ${AuthSession.issuerWithWellKnownUrl(selectedIssuer)} ...`);
    try {
      const doc = await AuthSession.fetchDiscoveryAsync(selectedIssuer);
      const ok =
        typeof doc.authorizationEndpoint === 'string' &&
        typeof doc.tokenEndpoint === 'string' &&
        doc.authorizationEndpoint.startsWith('https://');
      setOnlineOk(ok);
      setOnlineLog(
        ok
          ? [
              'PASS：在线拉取成功',
              `issuer=${doc.discoveryDocument?.issuer ?? selectedIssuer}`,
              `authorizationEndpoint=${doc.authorizationEndpoint}`,
              `tokenEndpoint=${doc.tokenEndpoint}`,
            ].join('\n')
          : `FAIL：返回文档缺少端点字段：${JSON.stringify(doc)}`
      );
    } catch (err) {
      setOnlineOk(false);
      setOnlineLog(
        `网络不可达或请求失败（请检查网络或切换其他 OIDC 端点重试）：${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setOnlineLoading(false);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；主校验使用本地 Discovery 文档完成 loadAsync 与缺少端点校验，无需真实 OAuth 凭据。可选在线拉取按钮需设备可访问外网。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证 Discovery 与 loadAsync」。'}</Text>
          <Text style={styles.text}>{'2. 可选：点击「验证在线 OIDC Discovery 拉取（fetchDiscoveryAsync）」验证真实网络请求。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Discovery 解析、loadAsync 与在线拉取">
        <View style={styles.actions}>
          <ActionButton
            label="验证 Discovery 与 loadAsync"
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
          <View style={styles.chipRow}>
            {ONLINE_ISSUERS.map((item) => {
              const active = selectedIssuer === item.issuer;
              return (
                <Pressable
                  key={item.issuer}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setSelectedIssuer(item.issuer)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.issuerHint}>{AuthSession.issuerWithWellKnownUrl(selectedIssuer)}</Text>
          <ActionButton
            label={onlineLoading ? '在线拉取中...' : '验证在线 OIDC Discovery 拉取'}
            disabled={onlineLoading}
            onPress={() => void verifyOnlineDiscovery()}
          />
        </View>
        {onlineLog ? (
          <Text
            style={[
              styles.log,
              onlineOk === true && styles.logPass,
              onlineOk === false && styles.logWarn,
            ]}
          >
            {onlineLog}
          </Text>
        ) : null}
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
  actions: { gap: 8 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: '#2563EB',
  },
  chipText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  issuerHint: {
    color: '#6B7280',
    fontSize: 12,
  },
  log: {
    marginTop: 10,
    fontSize: 12,
    lineHeight: 18,
    color: '#374151',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 10,
  },
  logPass: {
    color: '#065F46',
    backgroundColor: '#ECFDF5',
  },
  logWarn: {
    color: '#92400E',
    backgroundColor: '#FFFBEB',
  },
});
