import { Text } from 'react-native';
import * as API from 'expo-system-ui';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { processColor } from 'react-native';

const expected = "返回合法的颜色值，或 null 表示未设置根窗口背景色。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const result = await API.getBackgroundColorAsync();
    assertResult(result === null || processColor(result) != null, '返回值不能解析为颜色。');
    return '根窗口底色：' + (result === null ? 'null' : String(result));
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在 Demo 中启动。可以先到「根窗口观察」设置一个可辨认的颜色。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取根窗口底色」。"}</Text>
        <Text>{"2. 在「执行结果」查看原始返回值。与根视图未设置时的 null 或已知底色对照。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取根窗口底色"}>
        <ActionButton
          label={"读取根窗口底色"}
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
