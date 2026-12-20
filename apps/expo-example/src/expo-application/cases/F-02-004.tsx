import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'iOS 返回 ApplicationReleaseType 枚举内的值；HarmonyOS/Android/Web 为 iOS 特有 API，直接显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(
      API.ApplicationReleaseType.UNKNOWN === 0 &&
        API.ApplicationReleaseType.APP_STORE === 5,
      'ApplicationReleaseType 枚举导出不完整。'
    );
    if (Platform.OS !== 'ios') {
      let unavailableCode = '';
      try {
        await API.getIosApplicationReleaseTypeAsync();
      } catch (error) {
        unavailableCode = typeof error === 'object' && error && 'code' in error ? String(error.code) : String(error);
      }
      assertResult(
        unavailableCode === 'ERR_UNAVAILABLE',
        `非 iOS 平台调用 getIosApplicationReleaseTypeAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
      );
      throw new CaseConditionError(
        '该 API（getIosApplicationReleaseTypeAsync）为 iOS 平台特有，HarmonyOS 不适用（ApplicationReleaseType 枚举已导出，调用安全抛出 UnavailabilityError，不会崩溃）。'
      );
    }
    const value = await API.getIosApplicationReleaseTypeAsync();
    const name = API.ApplicationReleaseType[value];
    assertResult(typeof name === 'string', '返回值不属于 ApplicationReleaseType。');
    return name + '（' + value + '）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 iOS（记录测试包来自模拟器、本地开发或分发渠道）。HarmonyOS 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取 iOS 发布类型」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且无崩溃；iOS 核对枚举名称和数值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取 iOS 发布类型'}>
        <ActionButton
          label={'读取 iOS 发布类型'}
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
