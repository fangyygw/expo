import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withDatabase, expectRejection } from '../sqliteFixtures';

const expected = "已释放的语句无法再次执行。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const statement = db.prepareSync('SELECT label AS value FROM sample WHERE id = ?');
      let finalized = false;
      try {
        statement.finalizeSync();
        finalized = true;
      } finally {
        if (!finalized) {
          try {
            statement.finalizeSync();
          } catch {
            // preserve primary error
          }
        }
      }
      await expectRejection(async () => { statement.executeSync(1); });
      return '释放之后拒绝执行旧语句。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「finalizeSync」。程序创建隔离数据并调用 SQLiteStatement.finalizeSync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"finalizeSync"}>
        <ActionButton
          label={"finalizeSync"}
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
