import { Platform, Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "Android 允许高精度后网络定位提供器可用；HarmonyOS / iOS 直接显示「条件不满足」。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        '该 API（enableNetworkProviderAsync）为 Android 平台特有，HarmonyOS / iOS 不适用。HarmonyOS 定位精度由系统定位服务统一管理，无需单独开启网络定位提供器。'
      );
    }
    await API.enableNetworkProviderAsync();
    const value = await API.getProviderStatusAsync();
    assertResult(value.networkAvailable === true, '网络定位未开启。');
    return 'networkAvailable：true';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 Android 平台适用（@platform android）。HarmonyOS / iOS 上不支持该 API。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「请求开启网络定位」。Android 上若弹出高精度提示请点击允许；HarmonyOS / iOS 将直接判定。"}</Text>
        <Text>{"2. 查看「执行结果」：Android 检查 networkAvailable，HarmonyOS / iOS 应显示「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"请求开启网络定位"}>
        <ActionButton
          label={"请求开启网络定位"}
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
