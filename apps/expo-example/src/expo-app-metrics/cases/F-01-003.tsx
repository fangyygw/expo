import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics, demoEventName, readDemoLog } from '../metricsChecks';

const expected = "设置时写入的日志含 expoDemo 属性，清除后写入的日志不含此值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const first = demoEventName();
    const second = first + '-after-clear';
    API.default.setGlobalAttributes({ expoDemo: 'global' });
    try {
      API.default.logEvent(first);
      const withContext = await readDemoLog(first);
      assertResult(withContext.attributes?.expoDemo === 'global', '未记录全局测试属性。');
    } finally {
      API.default.setGlobalAttributes(null);
    }
    API.default.logEvent(second);
    const cleared = await readDemoLog(second);
    assertResult(cleared.attributes?.expoDemo === undefined, '清除后仍有全局测试属性。');
    return '设置后：global；清除后：无测试属性';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。 会暂时设置全局属性，结束后恢复为空。仅在默认属性为空的 Demo 中执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对全局测试属性」。"}</Text>
        <Text>{"2. 程序设置 expoDemo 值并记一条合成日志，清除后再记一条日志。查看「执行结果」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对全局测试属性"}>
        <ActionButton
          label={"核对全局测试属性"}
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
