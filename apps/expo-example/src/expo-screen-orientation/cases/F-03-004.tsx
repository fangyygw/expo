import { Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "解锁后策略为 DEFAULT。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const previous = await API.getOrientationLockAsync();
    try {
      await API.lockAsync(API.OrientationLock.PORTRAIT_UP);
      await API.unlockAsync();
      const actual = await API.getOrientationLockAsync();
      assertResult(actual === API.OrientationLock.DEFAULT, '解锁后仍有锁定策略。');
      return '策略：' + API.OrientationLock[actual];
    } finally {
      if (previous === API.OrientationLock.DEFAULT) {
        await API.unlockAsync();
      } else if (await API.supportsOrientationLockAsync(previous)) {
        await API.lockAsync(previous);
      } else {
        await API.unlockAsync();
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用支持方向锁定的移动设备。在系统设置打开自动旋转后测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「取消临时旋转锁定」。先准备竖屏锁定，再调用解锁。"}</Text>
        <Text>{"2. 查看「执行结果」中的解锁状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"取消临时旋转锁定"}>
        <ActionButton
          label={"取消临时旋转锁定"}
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
