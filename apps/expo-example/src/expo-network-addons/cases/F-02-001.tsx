import { Platform, Text } from 'react-native';
import * as API from 'expo-network-addons';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const harmonyAPI = API as unknown as typeof import('expo-network-addons/src/index.harmony');
const expected = '原生接口以 ERR_NETWORK_URL 拒绝非 HTTPS 地址。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (typeof harmonyAPI.inspectEncodingAsync !== 'function') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）未暴露 JS 探测函数 inspectEncodingAsync：Android / iOS 的 expo-network-addons 通过原生网络栈透明生效，不提供独立 JS 方法；HarmonyOS 版本提供该探测接口。`
      );
    }
    assertResult(
      typeof harmonyAPI.inspectEncodingAsync === 'function',
      '模块入口未导出 inspectEncodingAsync。'
    );

    const samples = ['invalid:fixture', 'http://example.com', ''];
    const logs: string[] = [];
    for (const sample of samples) {
      let rejected = false;
      try {
        await harmonyAPI.inspectEncodingAsync(sample);
      } catch (error) {
        rejected = true;
        const code =
          typeof error === 'object' && error && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        assertResult(
          code === 'ERR_NETWORK_URL' || /ERR_NETWORK_URL|HTTPS URL is required/i.test(String(error)),
          `输入 ${JSON.stringify(sample)} 的拒绝原因与协议校验不符：${String(error)}`
        );
        logs.push(`✓ ${JSON.stringify(sample)} → 拒绝（${code || String(error)}）`);
      }
      assertResult(rejected, `非法输入 ${JSON.stringify(sample)} 未被原生接口拒绝。`);
    }
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {
            'Android / iOS 上无 JS 探测函数（显示条件不满足）；HarmonyOS 上程序依次传入 invalid:fixture、http://example.com 与空字符串，原生参数校验会在创建网络请求前直接拒绝。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「拒绝不支持的协议」。'}</Text>
        <Text>{'2. 查看「执行结果」中每条非法输入的拦截日志与 ERR_NETWORK_URL 错误码。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="拒绝不支持的协议">
        <ActionButton
          label="拒绝不支持的协议"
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
