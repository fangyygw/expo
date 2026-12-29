import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { temporaryName } from '../sqliteFixtures';

const expected = "删除后重新打开同名临时数据库，查不到原来创建的表。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const name = temporaryName();
    const db = await API.openDatabaseAsync(name);
    try {
      await db.execAsync('CREATE TABLE test (id INTEGER)');
    } finally {
      await db.closeAsync();
    }
    await API.deleteDatabaseAsync(name);
    let missingRejected = false;
    try {
      await API.deleteDatabaseAsync(name);
    } catch {
      missingRejected = true;
    }
    assertResult(missingRejected, '删除不存在的临时库应抛出异常。');
    const reopened = await API.openDatabaseAsync(name);
    try {
      const row = await reopened.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'test'");
      assertResult(row === null, '删除后重开仍存在测试表。');
      return '重新打开同名临时库，测试表不存在；重复删除不存在库已正确报错。';
    } finally {
      await reopened.closeAsync();
      await API.deleteDatabaseAsync(name);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「deleteDatabaseAsync」。程序创建隔离数据并调用 deleteDatabaseAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"deleteDatabaseAsync"}>
        <ActionButton
          label={"deleteDatabaseAsync"}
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
