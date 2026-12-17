import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "内存连接可执行 SELECT 42 并返回 42。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const db = await API.openDatabaseAsync(':memory:');
    try {
      const value = await db.getFirstAsync<{ number: number }>('SELECT 42 AS number');
      assertResult(value?.number === 42, '内存数据库无法执行 SELECT。');
      return 'number：' + value.number;
    } finally {
      await db.closeAsync();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「openDatabaseAsync」。程序创建隔离数据并调用 openDatabaseAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"openDatabaseAsync"}>
        <ActionButton
          label={"openDatabaseAsync"}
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
