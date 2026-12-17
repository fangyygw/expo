import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "服务和后台状态均为布尔值；可选的定位提供器字段若返回，也应是布尔值。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.getProviderStatusAsync();
    assertResult(typeof value.locationServicesEnabled === 'boolean' && typeof value.backgroundModeEnabled === 'boolean', '缺少定位服务或后台模式状态。');
    for (const flag of [value.gpsAvailable, value.networkAvailable, value.passiveAvailable]) {
      assertResult(flag === undefined || typeof flag === 'boolean', '定位提供器状态不是布尔值。');
    }
    return JSON.stringify(value);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用安装了定位模块的测试设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取定位服务详情」。"}</Text>
        <Text>{"2. 查看「执行结果」中的 locationServicesEnabled、backgroundModeEnabled 及平台附加字段。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取定位服务详情"}>
        <ActionButton
          label={"读取定位服务详情"}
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
