import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { temporaryName } from '../sqliteFixtures';

const expected = "监听只针对本用例创建的连接和 sample 表，插入 ID 22 后收到对应 rowId。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const name = temporaryName();
    const db = await API.openDatabaseAsync(name, { enableChangeListener: true });
    let hit = false;
    const subscription = API.addDatabaseChangeListener((event) => {
      if (event.databaseFilePath.endsWith(name) && event.tableName === 'sample' && event.rowId === 22) hit = true;
    });
    try {
      await db.execAsync('CREATE TABLE sample (id INTEGER PRIMARY KEY); INSERT INTO sample VALUES (22)');
      for (let tick = 0; !hit && tick < 20; tick++) await new Promise((resolve) => setTimeout(resolve, 50));
      assertResult(hit, '未收到本数据库和目标行的变更事件。');
      return 'sample 表的 rowId 22 事件已回传。';
    } finally {
      subscription.remove();
      await db.closeAsync();
      await API.deleteDatabaseAsync(name);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对数据库变更事件」。程序创建隔离数据并调用 addDatabaseChangeListener。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对数据库变更事件"}>
        <ActionButton
          label={"核对数据库变更事件"}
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
