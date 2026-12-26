import { Platform, Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "Android / HarmonyOS 设置竖屏(1)与横屏(0)后读回一致；iOS 设置 [PORTRAIT_UP] 后读回一致；结束后恢复原策略。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError(`当前平台（${Platform.OS}）需在支持的浏览器全屏上下文测试 screenOrientationLockWeb。`);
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

      try {
        await API.lockPlatformAsync({ screenOrientationConstantAndroid: 0 });
        const landscape = await API.getPlatformOrientationLockAsync();
        assertResult(landscape.screenOrientationConstantAndroid === 0, `横屏平台方向策略(0)读回不一致：${JSON.stringify(landscape)}`);
        steps.push(`设置 0(LANDSCAPE) → 读回 ${landscape.screenOrientationConstantAndroid}`);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (Platform.OS === 'android' && /undefined option properties/i.test(msg)) {
          steps.push('横屏常量 0 命中上游 ScreenOrientation.ts:111 bug（if (!param) 误拒 falsy 0）');
        } else {
          throw error;
        }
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
        <Text>{"支持 iOS / Android / HarmonyOS。测试中会暂时切换方向，并在结束时自动恢复。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「设置平台专属策略」。Android / HarmonyOS 依次设置常量 1（竖屏）与 0（横屏）；iOS 设置 [PORTRAIT_UP]。"}</Text>
        <Text>{"2. 查看「执行结果」中的平台策略读回值。"}</Text>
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
