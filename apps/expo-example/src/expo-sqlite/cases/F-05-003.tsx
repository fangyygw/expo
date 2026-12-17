import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = "变更集非空。应用逆变更后，ID 2 不存在。 禁用期间写入的 ID 3 保留。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const session = await db.createSessionAsync('main');
      try {
        await session.attachAsync('sample');
        await session.enableAsync(false);
        await db.execAsync("INSERT INTO sample VALUES (3, '不记录')");
        await session.enableAsync(true);
        await db.execAsync("INSERT INTO sample VALUES (2, '计入变更')");
        const inverse = await session.invertChangesetAsync(await session.createChangesetAsync());
        assertResult(inverse instanceof Uint8Array && inverse.length > 0, '变更集为空。');
        await session.applyChangesetAsync(inverse);
        const row = await db.getFirstAsync('SELECT id FROM sample WHERE id = 2');
        assertResult(row === null, '反向变更集未撤销样例插入。');
        assertResult((await db.getFirstAsync('SELECT id FROM sample WHERE id = 3')) !== null, '禁用期间的插入不应进入变更集。');
        return '反向变更集字节：' + inverse.length + '；已撤销 ID 2';
      } finally {
        await session.closeAsync();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「enableAsync」。程序创建隔离数据并调用 SQLiteSession.enableAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"enableAsync"}>
        <ActionButton
          label={"enableAsync"}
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
