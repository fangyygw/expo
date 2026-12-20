import { Text } from 'react-native';
import * as API from 'expo-background-fetch';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '获取到有效 BackgroundFetchStatus 枚举值（平台无状态时允许 null），且 BackgroundFetchStatus 与 BackgroundFetchResult 枚举常量完整。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const status = await API.getStatusAsync();
    assertResult(
      status === null || typeof API.BackgroundFetchStatus[status] === 'string',
      `原生返回了未知状态值：${String(status)}。`
    );
    assertResult(
      API.BackgroundFetchStatus.Denied === 1 &&
        API.BackgroundFetchStatus.Restricted === 2 &&
        API.BackgroundFetchStatus.Available === 3,
      'BackgroundFetchStatus 枚举值与上游定义不一致。'
    );
    assertResult(
      API.BackgroundFetchResult.NoData === 1 &&
        API.BackgroundFetchResult.NewData === 2 &&
        API.BackgroundFetchResult.Failed === 3,
      'BackgroundFetchResult 枚举值与上游定义不一致。'
    );
    const statusLabel =
      status === null ? 'null（状态无效或不可用）' : `${status} (${API.BackgroundFetchStatus[status]})`;
    return [
      `1. getStatusAsync() => ${statusLabel}`,
      '2. BackgroundFetchStatus 校验通过（Denied=1, Restricted=2, Available=3）',
      '3. BackgroundFetchResult 校验通过（NoData=1, NewData=2, Failed=3）',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'已安装启用 expo-background-fetch 原生模块的示例应用（注：该包已由 expo-background-task 替代，仍保持兼容）。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「读取后台调度状态」按钮。'}</Text>
        <Text>{'2. 查看「执行结果」中的状态值与枚举校验日志，确认 Result 自动判定为 PASS。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取后台调度状态">
        <ActionButton
          label="读取后台调度状态"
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
