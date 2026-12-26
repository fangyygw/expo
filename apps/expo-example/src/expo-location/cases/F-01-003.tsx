import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 允许高精度后网络定位提供器可用；iOS / HarmonyOS 显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = [`[步骤1] 当前平台 Platform.OS=${Platform.OS}`];
    if (Platform.OS !== 'android') {
      const msg = `当前平台（${Platform.OS}）不适用：enableNetworkProviderAsync 为 Android 平台特有（@platform android），iOS / HarmonyOS 的定位精度由系统统一管理，无需单独开启网络定位提供器。`;
      steps.push(`[步骤2] 判定条件不满足：${msg}`);
      setLogs(steps);
      throw new CaseConditionError(msg);
    }
    steps.push('[步骤2] 调用 enableNetworkProviderAsync()');
    await API.enableNetworkProviderAsync();
    const value = await API.getProviderStatusAsync();
    steps.push(`[步骤3] provider.networkAvailable=${value.networkAvailable}`);
    assertResult(value.networkAvailable === true, '网络定位未开启。');
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android 平台适用（@platform android）。iOS / HarmonyOS 上不支持该 API。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「请求开启网络定位」。Android 上若弹出高精度提示请点击允许；iOS / HarmonyOS 将直接判定。'}
        </Text>
        <Text>
          {'2. 查看「交互测试」中的步骤日志及「执行结果」：Android 检查 networkAvailable，iOS / HarmonyOS 应显示「条件不满足」。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="请求开启网络定位">
        <ActionButton
          label="请求开启网络定位"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {logs.length > 0 ? <Note>{logs.join('\n')}</Note> : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
