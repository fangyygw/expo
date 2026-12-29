import { useMemo, useState } from 'react';
import * as AuthSession from 'expo-auth-session';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '调用 promptAsync 拉起浏览器且并发第二次调用立即返回 { type: "locked" }；返回应用或通过深链回跳后返回 dismiss/cancel/success，调用 dismiss() 可结束 JS 等待态并释放会话锁。';

const LOCAL_BROWSER_DISCOVERY: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://example.com/',
};

export default function TestCase() {
  const redirectUri = useMemo(
    () => AuthSession.makeRedirectUri({ scheme: 'expoexample', path: 'auth-callback' }),
    []
  );
  const config = useMemo(
    () => ({ clientId: 'demo-client', redirectUri }),
    [redirectUri]
  );
  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    config,
    LOCAL_BROWSER_DISCOVERY
  );
  const { state, run } = useCaseResult();
  const [dismissBusy, setDismissBusy] = useState(false);
  const [dismissLog, setDismissLog] = useState<string | null>(null);
  const [dismissOk, setDismissOk] = useState<boolean | null>(null);

  async function verifyBrowserPrompt() {
    assertResult(request !== null, 'AuthRequest 尚未完成初始化，请稍后重试。');
    const pending = promptAsync();
    const second = await promptAsync();
    assertResult(
      second.type === 'locked',
      `并发调用 promptAsync() 预期返回 locked，实际：${JSON.stringify(second)}`
    );

    const result = await pending;
    assertResult(
      result.type === 'dismiss' || result.type === 'cancel' || result.type === 'success',
      `浏览器授权返回非预期状态：${JSON.stringify(result)}`
    );
    if (result.type === 'success') {
      assertResult(
        typeof result.params?.code === 'string' && result.params.code.length > 0,
        `成功回跳缺少 code 参数：${JSON.stringify(result)}`
      );
    }

    return [
      `redirectUri=${redirectUri}`,
      `state=${request.state}`,
      `concurrentCheck=locked ok`,
      `result=${JSON.stringify(result)}`,
      '请人工核对浏览器拉起与返回/回跳体验后点击通过',
    ].join('\n');
  }

  async function verifyDismiss() {
    if (dismissBusy) return;
    if (!request) {
      setDismissOk(false);
      setDismissLog('AuthRequest 尚未就绪，请稍后重试。');
      return;
    }
    setDismissBusy(true);
    setDismissOk(null);
    setDismissLog('正在拉起授权会话，计划约 800ms 后调用 AuthSession.dismiss()...');
    const timer = setTimeout(() => {
      AuthSession.dismiss();
    }, 800);
    try {
      const result = await request.promptAsync(LOCAL_BROWSER_DISCOVERY);
      const ok = result.type === 'dismiss' || result.type === 'cancel';
      setDismissOk(ok);
      setDismissLog(
        `${ok ? 'PASS' : 'FAIL'}：dismiss() 后结果=${JSON.stringify(result)}（注：Android / HarmonyOS 无法强制关闭外部浏览器标签页，若停留在浏览器请手动切回应用）`
      );
    } catch (err) {
      setDismissOk(false);
      setDismissLog(`FAIL：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      clearTimeout(timer);
      setDismissBusy(false);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；示例应用需注册 URL scheme（当前为 expoexample）。Android / HarmonyOS 无原生 ASWebAuthenticationSession，dismiss() 仅结束 JS 等待态，无法关闭外部浏览器页面。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「发起浏览器授权并验证并发锁」，观察浏览器打开后手动返回应用，或使用深链回调：\n   ' +
              `${redirectUri}?code=demo_ok&state=${request?.state ?? '<state>'}`}
          </Text>
          <Text style={styles.text}>
            {'2. 可选：点击「拉起并自动调用 dismiss() 结束会话」，观察约 800ms 后返回应用确认会话锁已释放。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="浏览器授权拉起、并发锁与 dismiss">
        <DataRow label="AuthRequest 状态" value={request ? '已就绪' : '初始化中'} />
        <DataRow label="redirectUri" value={redirectUri} />
        <DataRow label="当前 state" value={request?.state ?? '生成中'} />
        <DataRow label="最近 response" value={response ? response.type : 'null'} />
        <View style={styles.actions}>
          <ActionButton
            label="发起浏览器授权并验证并发锁"
            disabled={state.phase === 'running' || !request}
            onPress={() => void run(verifyBrowserPrompt)}
          />
          <ActionButton
            label={dismissBusy ? '执行 dismiss() 校验中...' : '拉起并自动调用 dismiss() 结束会话'}
            disabled={dismissBusy || !request}
            onPress={() => void verifyDismiss()}
          />
        </View>
        {dismissLog ? (
          <Text
            style={[
              styles.log,
              dismissOk === true && styles.logPass,
              dismissOk === false && styles.logFail,
            ]}
          >
            {dismissLog}
          </Text>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  actions: { gap: 8, marginTop: 8 },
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
  logFail: {
    color: '#991B1B',
    backgroundColor: '#FEF2F2',
  },
});
