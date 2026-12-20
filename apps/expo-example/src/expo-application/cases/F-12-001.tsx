import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回有效 Date，时间大于 Unix 纪元且不晚于当前时间。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 没有应用安装时间。');
    const now = Date.now();
    const value = await API.getInstallationTimeAsync();
    const ts = value instanceof Date ? value.getTime() : NaN;
    assertResult(
      value instanceof Date && Number.isFinite(ts) && ts > 0 && ts <= now,
      `首次安装时间无效：实际=${String(value)}（ts=${ts}，now=${now}）`
    );
    return [
      `首次安装（ISO）：${value.toISOString()}`,
      `时间戳：${ts} ms（当前时间：${now} ms）`,
      '校验：Date 实例有效，0 < firstInstallTime <= Date.now()',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用鸿蒙、Android 或 iOS。设备系统时间需正确。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取首次安装时间」。'}</Text>
        <Text>{'2. 在「执行结果」核对返回的 ISO 时间和毫秒时间戳是否合理。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取首次安装时间'}>
        <ActionButton
          label={'读取首次安装时间'}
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
