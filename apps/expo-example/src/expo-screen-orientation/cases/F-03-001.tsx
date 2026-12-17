import { Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回有效 OrientationLock 枚举。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const lock = await API.getOrientationLockAsync();
    assertResult(typeof API.OrientationLock[lock] === 'string', '不是有效的方向锁定枚举。');
    return API.OrientationLock[lock] + '（' + lock + '）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用支持方向锁定的移动设备。在系统设置打开自动旋转后测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取锁定策略」。"}</Text>
        <Text>{"2. 查看「执行结果」中的名称和值，与当前应用的方向策略对照。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取锁定策略"}>
        <ActionButton
          label={"读取锁定策略"}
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
