import { Text } from 'react-native';
import * as API from 'expo-cellular';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回 CellularGeneration 的成员。无网络或权限不足时允许 UNKNOWN。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const generation = await API.getCellularGenerationAsync();
    const name = API.CellularGeneration[generation];
    assertResult(typeof name === 'string', '移动网络类型不属于 CellularGeneration。');
    return name + '（' + generation + '）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用支持蜂窝网络的设备。对照测试先关闭 Wi-Fi，并确认移动数据已开启。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取移动网络制式」，记录 2G、3G、4G、5G 或 UNKNOWN。"}</Text>
        <Text>{"2. 通过系统快捷面板开启飞行模式后回到应用复读。测试完成后恢复原来的网络设置。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取移动网络制式"}>
        <ActionButton
          label={"读取移动网络制式"}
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
