import * as Updates from 'expo-updates';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '在未开启防变砖开关或禁用态的示例构建中，未授权的 URL 覆盖与未配置请求头覆盖均应被安全拦截并抛出异常。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let urlErr = '';
    let headerErr = '';
    try {
      Updates.setUpdateURLAndRequestHeadersOverride({
        updateUrl: 'https://example.com/manifest',
        requestHeaders: {},
      });
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const msg = error instanceof Error ? error.message : String(error);
      urlErr = code ? `${code}: ${msg}` : msg;
    } finally {
      try {
        Updates.setUpdateURLAndRequestHeadersOverride(null);
      } catch {}
    }

    try {
      Updates.setUpdateRequestHeadersOverride({ 'x-unconfigured-qa': '1' });
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const msg = error instanceof Error ? error.message : String(error);
      headerErr = code ? `${code}: ${msg}` : msg;
    } finally {
      try {
        Updates.setUpdateRequestHeadersOverride(null);
      } catch {}
    }

    assertResult(Boolean(urlErr), '未授权的 URL 覆盖未被安全护栏拦截');
    assertResult(Boolean(headerErr), '未配置的请求头覆盖未被安全护栏拦截');
    return `URL 覆盖拦截：${urlErr}\n请求头覆盖拦截：${headerErr}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在未配置 disableAntiBrickingMeasures 或未启用更新的示例构建上运行（iOS、Android、HarmonyOS）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证运行时覆盖安全护栏」。'}</Text>
        <Text>{'2. 在 Result 中确认两项非法覆盖均被拦截。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="请求头与更新地址覆盖安全护栏">
        <ActionButton
          label="验证运行时覆盖安全护栏"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
