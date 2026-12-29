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
    let hitCount = 0;
    let matchedExactPath = false;
    const seenTypeIds = new Set<string>();
    const subscription = API.addDatabaseChangeListener((event) => {
      if (event.tableName === 'sample' && event.rowId === 22 && event.databaseFilePath.endsWith(name)) {
        hitCount++;
        if (event.databaseFilePath === db.databasePath) {
          matchedExactPath = true;
        }
        const rawEvent = event as { typeId?: unknown };
        if (typeof rawEvent.typeId === 'string') {
          seenTypeIds.add(rawEvent.typeId);
        }
      }
    });
    try {
      await db.execAsync(
        'CREATE TABLE sample (id INTEGER PRIMARY KEY, val TEXT); ' +
          "INSERT INTO sample VALUES (22, 'a'); " +
          "UPDATE sample SET val = 'b' WHERE id = 22; " +
          'DELETE FROM sample WHERE id = 22'
      );
      for (let tick = 0; hitCount < 3 && tick < 20; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      assertResult(hitCount >= 3, '未收到完整的 3 次变更事件，实际：' + String(hitCount));
      assertResult(
        matchedExactPath,
        'event.databaseFilePath 与 db.databasePath 不一致：' + db.databasePath
      );
      if (seenTypeIds.size > 0) {
        assertResult(
          seenTypeIds.has('insert') && seenTypeIds.has('update') && seenTypeIds.has('delete'),
          'typeId 事件不完整：' + JSON.stringify(Array.from(seenTypeIds))
        );
      }
      return (
        'sample 表 rowId=22 已收到 ' +
        hitCount +
        ' 次变更事件，databaseFilePath 与 db.databasePath 精确一致' +
        (seenTypeIds.size > 0 ? `（typeId=${Array.from(seenTypeIds).join('/')}）` : '') +
        '。'
      );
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
