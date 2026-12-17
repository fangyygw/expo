import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "两个值均为有效 Date，首次安装不晚于最后更新，最后更新不晚于当前时间。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('仅鸿蒙和 Android 提供应用更新时间。');
    }
    const [installed, updated] = await Promise.all([API.getInstallationTimeAsync(), API.getLastUpdateTimeAsync()]);
    assertResult(installed instanceof Date && updated instanceof Date && +installed > 0 && +installed <= +updated && +updated <= Date.now(), '安装或更新时间顺序不符。');
    return '首次安装：' + installed.toISOString() + '\n最后更新：' + updated.toISOString();
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙或 Android，设备时间需正确。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对应用更新时间」，程序同时读取首次安装时间和更新时间。"}</Text>
        <Text>{"2. 在「执行结果」核对两个时间的先后顺序。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对应用更新时间"}>
        <ActionButton
          label={"核对应用更新时间"}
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
