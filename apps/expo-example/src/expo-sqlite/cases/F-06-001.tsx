import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = 'await db.sql`SELECT id FROM sample WHERE id = ${1}` 返回长度为 1 的对象数组 [{ id: 1 }]。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const result = await db.sql<{ id: number }>`SELECT id FROM sample WHERE id = ${1}`;
      assertResult(Array.isArray(result) && result[0]?.id === 1, '模板查询结果错误。');
      return 'SQLiteDatabase.sql 绑定 id=1 返回：' + JSON.stringify(result);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「标签查询 sql」。程序创建隔离数据并调用 SQLiteDatabase.sql。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"标签查询 sql"}>
        <ActionButton
          label={"标签查询 sql"}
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
