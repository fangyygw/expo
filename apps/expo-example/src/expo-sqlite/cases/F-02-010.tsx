import { Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "独立副本中能读取源数据库的「示例」行。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const origin = API.openDatabaseSync(':memory:', { useNewConnection: true });
    try {
      origin.execSync("CREATE TABLE test (label TEXT); INSERT INTO test VALUES ('示例')");
      const copy = API.openDatabaseSync(':memory:', { useNewConnection: true });
      try {
        API.backupDatabaseSync({ sourceDatabase: origin, destDatabase: copy });
        const row = copy.getFirstSync<{ label: string }>('SELECT label FROM test');
        assertResult(row?.label === '示例', '数据库副本缺少样例行。');
        return '副本 label：' + row.label;
      } finally {
        copy.closeSync();
      }
    } finally {
      origin.closeSync();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「backupDatabaseSync」。程序创建隔离数据并调用 backupDatabaseSync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"backupDatabaseSync"}>
        <ActionButton
          label={"backupDatabaseSync"}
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
