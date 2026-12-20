import { Platform, Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "平台方向策略 1（竖屏）与 0（横屏）均读回一致，结束后恢复原策略。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony' && Platform.OS !== 'ios') {
      throw new CaseConditionError('此用例使用 Android/HarmonyOS 或 iOS 平台专属方向策略。');
    }
    const previous = await API.getOrientationLockAsync();
    const steps: string[] = [];
    try {
      if (Platform.OS === 'ios') {
        await API.lockPlatformAsync({ screenOrientationArrayIOS: [API.Orientation.PORTRAIT_UP] });
        const portrait = await API.getPlatformOrientationLockAsync();
        assertResult(
          portrait.screenOrientationArrayIOS?.includes(API.Orientation.PORTRAIT_UP) === true,
          `iOS 竖屏平台方向策略读回不一致：${JSON.stringify(portrait)}`
        );
        steps.push(`设置 [PORTRAIT_UP] → 读回 ${JSON.stringify(portrait.screenOrientationArrayIOS)}`);
        return steps.join('；');
      }

      await API.lockPlatformAsync({ screenOrientationConstantAndroid: 1 });
      const portrait = await API.getPlatformOrientationLockAsync();
      assertResult(portrait.screenOrientationConstantAndroid === 1, `竖屏平台方向策略读回不一致：${JSON.stringify(portrait)}`);
      steps.push(`设置 1(PORTRAIT) → 读回 ${portrait.screenOrientationConstantAndroid}`);

      if (String(Platform.OS) === 'harmony') {
        await API.lockPlatformAsync({ screenOrientationConstantAndroid: 0 });
        const landscape = await API.getPlatformOrientationLockAsync();
        assertResult(landscape.screenOrientationConstantAndroid === 0, `横屏平台方向策略(0)读回不一致：${JSON.stringify(landscape)}`);
        steps.push(`设置 0(LANDSCAPE) → 读回 ${landscape.screenOrientationConstantAndroid}`);
      }
      return steps.join('；');
    } finally {
      if (previous === API.OrientationLock.DEFAULT) await API.unlockAsync();
      else if (await API.supportsOrientationLockAsync(previous)) await API.lockAsync(previous);
      else await API.unlockAsync();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙或 Android。测试中会暂时切换方向，并在结束时自动恢复。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「设置平台专属策略」。程序依次使用常量 1（竖屏）与 0（横屏，HarmonyOS）调用 lockPlatformAsync。"}</Text>
        <Text>{"2. 查看「执行结果」中的平台策略读回整数。"}</Text>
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
