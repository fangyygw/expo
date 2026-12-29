import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { expectRejection } from '../sqliteFixtures';

const expected = "关闭的句柄拒绝后续查询。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const db = await API.openDatabaseAsync(':memory:');
    try {
      await db.closeAsync();
    } catch (error) {
      try {
        await db.closeAsync();
      } catch {
        // preserve primary error
      }
      throw error;
    }
    await expectRejection(async () => { await db.getFirstAsync('SELECT 1'); });
    return '关闭后查询被拒绝。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「关闭数据库 Async」。程序创建隔离数据并调用 SQLiteDatabase.closeAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"关闭数据库 Async"}>
        <ActionButton
          label={"关闭数据库 Async"}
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
