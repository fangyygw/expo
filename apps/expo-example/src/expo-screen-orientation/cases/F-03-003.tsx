import { Platform, Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "平台方向策略读回为 1。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('此用例使用 Android 兼容的整数策略。');
    }
    const previous = await API.getOrientationLockAsync();
    try {
      await API.lockPlatformAsync({ screenOrientationConstantAndroid: 1 });
      const actual = await API.getPlatformOrientationLockAsync();
      assertResult(actual.screenOrientationConstantAndroid === 1, '平台方向策略读回不一致。');
      return '平台方向策略：' + actual.screenOrientationConstantAndroid;
    } finally {
      if (previous === API.OrientationLock.DEFAULT) await API.unlockAsync();
      else if (await API.supportsOrientationLockAsync(previous)) await API.lockAsync(previous);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙或 Android。测试中会暂时锁为竖屏，并在结束时恢复。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「设置平台专属策略」。程序使用常量 1 请求竖屏。"}</Text>
        <Text>{"2. 查看「执行结果」中的策略整数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"设置平台专属策略"}>
        <ActionButton
          label={"设置平台专属策略"}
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
