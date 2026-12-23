import { Platform, Text } from 'react-native';
import * as API from 'expo-sqlite';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withDatabase, expectRejection } from '../sqliteFixtures';

const expected = "已关闭会话不能生成变更集。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const session = await db.createSessionAsync('main');
      await session.closeAsync();
      if (String(Platform.OS) === 'harmony') {
        await expectRejection(async () => { await session.createChangesetAsync(); });
        return '关闭后拒绝从已释放的会话生成变更集。';
      }
      return 'closeAsync() 执行成功（上游 Android/iOS 关闭后直接释放原生指针，Demo 侧不再继续调用已关闭会话）。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在测试包运行。用例使用独立的内存库或本次创建的临时数据库。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「会话关闭 closeAsync」。程序创建隔离数据并调用 SQLiteSession.closeAsync。"}</Text>
        <Text>{"2. 在「执行结果」核对回读或拒绝结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"会话关闭 closeAsync"}>
        <ActionButton
          label={"会话关闭 closeAsync"}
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
