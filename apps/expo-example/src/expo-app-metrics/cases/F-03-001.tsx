import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics } from '../metricsChecks';

const expected = "开始和结束事件均恰好有一条 Hook 监听。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const observer = API.useNetworkRequestObserver({ filter: { methods: ['GET'] } });
  async function verify() {
    requireNativeMetrics();
    const started = observer.listenerCount('requestStarted');
    const finished = observer.listenerCount('requestCompleted');
    assertResult(started === 1 && finished === 1, 'Hook 未绑定两个事件订阅。');
    return '开始监听：' + started + '；结束监听：' + finished;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 打开用例，Hook 自动创建绑定 GET 方法的观察器。"}</Text>
        <Text>{"2. 点击「核对 Hook 自动订阅」，查看「执行结果」中的两个事件监听数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对 Hook 自动订阅"}>
        <ActionButton
          label={"核对 Hook 自动订阅"}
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
