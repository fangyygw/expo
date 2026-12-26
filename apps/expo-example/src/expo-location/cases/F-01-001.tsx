import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '服务和后台状态均为布尔值；可选的定位提供器字段若返回，也应是布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = ['[步骤1] 调用 getProviderStatusAsync()'];
    const value = await API.getProviderStatusAsync();
    steps.push(`[步骤2] 返回值=${JSON.stringify(value)}`);
    assertResult(
      typeof value.locationServicesEnabled === 'boolean' &&
        typeof value.backgroundModeEnabled === 'boolean',
      '缺少定位服务或后台模式状态。'
    );
    for (const flag of [value.gpsAvailable, value.networkAvailable, value.passiveAvailable]) {
      assertResult(flag === undefined || typeof flag === 'boolean', '定位提供器状态不是布尔值。');
    }
    steps.push('[步骤3] 布尔类型校验通过');
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取定位服务详情」。'}</Text>
        <Text>
          {'2. 查看「交互测试」中的步骤日志及「执行结果」中的 locationServicesEnabled、backgroundModeEnabled 及平台附加字段。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取定位服务详情">
        <ActionButton
          label="读取定位服务详情"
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
