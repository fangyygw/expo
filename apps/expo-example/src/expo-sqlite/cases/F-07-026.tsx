import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withKeyValueStore } from '../sqliteFixtures';

const expected = '写入 key-a="样例" 后调用 store.closeAsync() 关闭连接，再读取时自动重开仍返回 "样例"。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withKeyValueStore(async (store) => {
      await store.setItemAsync('key-a', '样例');
      await store.closeAsync();
      const reopened = await store.getItemAsync('key-a');
      assertResult(reopened === '样例', '关闭并重新打开后未恢复值。');
      return 'closeAsync() 后自动重开读回 key-a = ' + JSON.stringify(reopened);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「KV closeAsync」。程序创建隔离数据并调用 SQLiteStorage.closeAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"KV closeAsync"}>
        <ActionButton
          label={"KV closeAsync"}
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
