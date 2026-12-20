import { useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-battery';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Hook 返回布尔值且与同一时段的省电模式查询一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const current = API.useLowPowerMode();
  const latestRef = useRef(current);
  latestRef.current = current;

  async function verify() {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const hookValue = latestRef.current;
    const direct = await API.isLowPowerModeEnabledAsync();
    assertResult(typeof hookValue === 'boolean', '省电状态类型无效。');
    assertResult(
      hookValue === direct,
      `Hook：${String(hookValue)}；即时读取：${String(direct)}`
    );
    return `Hook 读数：${hookValue ? '已开启 (true)' : '未开启 (false)'}\n即时读取：${direct ? '已开启 (true)' : '未开启 (false)'}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'打开页面后等待 Hook 同步初始值，读取期间保持省电模式稳定。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 观察「交互测试」中实时显示的 Hook 省电状态（切换系统省电开关会自动更新）。'}</Text>
        <Text>{'2. 点击「核对省电模式 Hook」，程序对比 Hook 实时值与 isLowPowerModeEnabledAsync() 结果。'}</Text>
        <Text>{'3. 查看「执行结果」确认两者完全一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对省电模式 Hook">
        <DataRow label="useLowPowerMode 实时值" value={current ? '已开启 (true)' : '未开启 (false)'} />
        <ActionButton
          label="核对省电模式 Hook"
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
