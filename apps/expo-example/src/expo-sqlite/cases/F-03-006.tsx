import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase, expectRejection } from '../sqliteFixtures';

const expected = "不存在的扩展文件被拒绝，连接仍能查询。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      await expectRejection(async () => { await db.loadExtensionAsync('/expo-demo-missing-extension', 'sqlite3_expo_demo_init'); });
      const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM sample');
      assertResult(row?.id === 1, '扩展加载失败影响了数据库连接。');
      return '不存在的扩展被拒绝，测试表仍可查询。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「loadExtensionAsync」。程序创建隔离数据并调用 SQLiteDatabase.loadExtensionAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"loadExtensionAsync"}>
        <ActionButton
          label={"loadExtensionAsync"}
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
