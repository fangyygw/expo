import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回有效 Date，时间大于 Unix 纪元且不晚于当前时间。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 没有应用安装时间。');
    const value = await API.getInstallationTimeAsync();
    assertResult(value instanceof Date && +value > 0 && +value <= Date.now(), '首次安装时间无效。');
    return '首次安装：' + value.toISOString();
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙、Android 或 iOS。设备时间需正确。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取首次安装时间」。"}</Text>
        <Text>{"2. 在「执行结果」核对 ISO 格式时间与实际安装日期。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取首次安装时间"}>
        <ActionButton
          label={"读取首次安装时间"}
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
