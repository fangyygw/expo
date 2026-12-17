import { Platform, Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "只存在一条对应的启动标记，毫秒值非负。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('此用例用鸿蒙记录的指标名做断言。');
    API.default.markInteractive({ routeName: 'demo-metrics', params: { sample: true } });
    API.default.markInteractive({ routeName: 'demo-metrics', params: { sample: true } });
    const rows = (await API.default.getMainSession().getMetrics()).filter((metric) => metric.name === 'interactive');
    const row = rows[0];
    assertResult(rows.length === 1 && row && Number.isFinite(row.value) && row.value >= 0, '标记没有记录、重复或耗时无效。');
    return '记录数：' + rows.length + '；耗时：' + row.value + ' ms';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对进入可交互标记」。程序连续调用两次并从主会话读取标记。"}</Text>
        <Text>{"2. 查看「执行结果」，回读条数和耗时。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对进入可交互标记"}>
        <ActionButton
          label={"核对进入可交互标记"}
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
