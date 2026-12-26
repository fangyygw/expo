import * as Updates from 'expo-updates';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'readLogEntriesAsync 与 clearLogEntriesAsync 正常完成且返回值均为数组。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = await Updates.readLogEntriesAsync(3600000);
    assertResult(Array.isArray(before), '清理前 readLogEntriesAsync 未返回数组');
    await Updates.clearLogEntriesAsync();
    const after = await Updates.readLogEntriesAsync(3600000);
    assertResult(Array.isArray(after), '清理后 readLogEntriesAsync 未返回数组');
    return `清理前日志数=${before.length} → clearLogEntriesAsync() 完成 → 清理后日志数=${after.length}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS）。本操作仅清理本机示例应用更新日志。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「清理并回读日志」。'}</Text>
        <Text>{'2. 在 Result 中查看清理前后的日志条目计数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="清理本地更新日志 clearLogEntriesAsync">
        <ActionButton
          label="清理并回读日志"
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
