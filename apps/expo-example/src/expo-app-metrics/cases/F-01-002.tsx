import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics, demoEventName, readDemoLog } from '../metricsChecks';

const expected = "从主会话读回本轮合成事件，时间有效，属性值与输入一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const name = demoEventName();
    API.default.logEvent(name, { attributes: { expoDemo: 'sample' } });
    const log = await readDemoLog(name);
    assertResult(log.attributes?.expoDemo === 'sample' ||
      (log.attributes?.attributes as { expoDemo?: string } | undefined)?.expoDemo === 'sample', '事件的测试属性没有读回。');
    return '事件：' + log.name + '；时间：' + log.timestamp;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「写入一条测试事件」。程序使用唯一名称和固定的合成属性写一条日志。"}</Text>
        <Text>{"2. 在「执行结果」核对同名事件从主会话读回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"写入一条测试事件"}>
        <ActionButton
          label={"写入一条测试事件"}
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
