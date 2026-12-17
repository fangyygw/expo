import { Platform, Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "允许高精度后网络定位提供器可用。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError('只有 Android 提供网络定位设置请求。');
    await API.enableNetworkProviderAsync();
    const value = await API.getProviderStatusAsync();
    assertResult(value.networkAvailable === true, '网络定位未开启。');
    return 'networkAvailable：true';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 Android。关闭高精度位置服务后测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「请求开启网络定位」，如出现系统提示，允许改用高精度。"}</Text>
        <Text>{"2. 返回应用，在「执行结果」查看 networkAvailable。"}</Text>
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
