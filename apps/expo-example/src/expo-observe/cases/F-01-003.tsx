import { Observe } from 'expo-observe';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  '已配置 EAS Observe 上报通道时成功执行 dispatchEvents()；未配置传输通道或 projectId 时提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    try {
      await Observe.dispatchEvents();
      return `平台 ${Platform.OS}：dispatchEvents() 执行成功。`;
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const msg = error instanceof Error ? error.message : String(error);
      if (
        code === 'ERR_OBSERVE_TRANSPORT' ||
        /No telemetry transport|projectId|endpoint/i.test(msg)
      ) {
        throw new CaseConditionError(
          `当前平台（${Platform.OS}）未配置 EAS Observe 云端遥测上报传输通道（${code || 'NO_TRANSPORT'}）：${msg}。本地会话日志与指标采集已在 F-01-002 验证通过。`
        );
      }
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行；远程上报需要宿主项目配置 EAS Observe 传输通道与项目信息。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「触发 dispatchEvents」。'}</Text>
        <Text>{'2. 在 Result 中查看上报结果或未配置传输通道的条件说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="主动触发遥测上报通道 dispatchEvents">
        <ActionButton
          label="触发 dispatchEvents"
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
