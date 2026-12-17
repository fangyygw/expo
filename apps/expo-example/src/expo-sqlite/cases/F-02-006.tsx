import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = "序列化字节非空，恢复后能读回中文样本。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const bytes = await db.serializeAsync();
      assertResult(bytes instanceof Uint8Array && bytes.length > 0, '序列化结果为空。');
      const copy = await API.deserializeDatabaseAsync(bytes);
      try {
        const row = await copy.getFirstAsync<{ label: string }>('SELECT label FROM sample');
        assertResult(row?.label === '示例', '还原后的数据错误。');
        return '序列化字节：' + bytes.length + '；回读：' + row.label;
      } finally {
        await copy.closeAsync();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「导出内存库 Async」。程序创建隔离数据并调用 SQLiteDatabase.serializeAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"导出内存库 Async"}>
        <ActionButton
          label={"导出内存库 Async"}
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
