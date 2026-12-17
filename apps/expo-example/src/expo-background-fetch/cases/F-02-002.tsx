import { Platform, Text } from 'react-native';
import * as API from 'expo-background-fetch';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "有效间隔调用完成。鸿蒙实现应拒绝负数。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('负值断言针对当前鸿蒙实现。');
    let rejected = false;
    try {
      await API.setMinimumIntervalAsync(-1);
    } catch {
      rejected = true;
    }
    assertResult(rejected, '负间隔未被拒绝。');
    await API.setMinimumIntervalAsync(7200);
    return '负数被拒绝，最短间隔 7200 秒设置完成。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用启用对应原生后台模块的独立开发版 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「设置后台拉取最短间隔」。"}</Text>
        <Text>{"2. 查看「执行结果」中的调度状态、选项或事件。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"设置后台拉取最短间隔"}>
        <ActionButton
          label={"设置后台拉取最短间隔"}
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
