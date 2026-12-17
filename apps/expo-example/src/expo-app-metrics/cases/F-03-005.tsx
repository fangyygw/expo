import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics } from '../metricsChecks';

const expected = "新观察器构造成功，初始事件监听为 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const observer = new API.default.NetworkRequestObserver({ hosts: ['example.invalid'], methods: ['GET'] });
    try {
      assertResult(observer.listenerCount('requestStarted') === 0 && observer.listenerCount('requestCompleted') === 0, '初始监听数量不为零。');
      return '观察器已构造，开始及结束监听均为 0。';
    } finally {
      observer.release();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对观察器构造入口」。程序构造观察器、检查初始监听数量并释放。"}</Text>
        <Text>{"2. 查看「执行结果」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对观察器构造入口"}>
        <ActionButton
          label={"核对观察器构造入口"}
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
