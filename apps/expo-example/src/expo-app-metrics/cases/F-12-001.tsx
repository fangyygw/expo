import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics } from '../metricsChecks';

const expected = "释放前两个事件各有一个监听，释放后均为零。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const observer = new API.default.NetworkRequestObserver({ hosts: ['example.invalid'], methods: ['GET'] });
    const start = observer.addListener('requestStarted', () => {});
    const finish = observer.addListener('requestCompleted', () => {});
    try {
      assertResult(observer.listenerCount('requestStarted') === 1 && observer.listenerCount('requestCompleted') === 1, '没有注册双事件监听。');
    } finally {
      observer.release();
    }
    const started = observer.listenerCount('requestStarted');
    const finished = observer.listenerCount('requestCompleted');
    start.remove();
    finish.remove();
    assertResult(started === 0 && finished === 0, '释放后事件数量不是 0。');
    return '开始监听：1 → 0；结束监听：1 → 0';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「释放请求观察器」。程序用虚构域名创建观察器，添加两条监听，再释放对象。"}</Text>
        <Text>{"2. 在「执行结果」核对释放前后的监听数量。本页不发送请求。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"释放请求观察器"}>
        <ActionButton
          label={"释放请求观察器"}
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
