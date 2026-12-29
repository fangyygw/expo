import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected =
  'attachAsync(\'sample\') 后插入 id=2 产生非空 Uint8Array 变更集；closeAsync() 后可继续插入 id=3 并查回全部 3 行，验证会话正常分离且数据库保持健康。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      const session = await db.createSessionAsync('main');
      let closed = false;
      try {
        await session.attachAsync('sample');
        await db.runAsync('INSERT INTO sample VALUES (?, ?)', 2, '会话中写入');
        const changeset = await session.createChangesetAsync();
        assertResult(
          changeset instanceof Uint8Array && changeset.byteLength > 0,
          '会话变更集为空或不是 Uint8Array。'
        );
        await session.closeAsync();
        closed = true;
        await db.runAsync('INSERT INTO sample VALUES (?, ?)', 3, '关闭后写入');
        const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM sample');
        assertResult(count?.n === 3, '关闭会话后数据库写入或查询异常，实际行数：' + String(count?.n));
        return (
          '1. attachAsync("sample") 并插入 id=2，变更集字节数 = ' +
          changeset.byteLength +
          '\n2. closeAsync() 成功释放会话\n3. 关闭后继续插入 id=3 并查回 sample 总行数 = ' +
          count.n
        );
      } finally {
        if (!closed) {
          try {
            await session.closeAsync();
          } catch {
            // preserve primary error
          }
        }
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在测试包运行（iOS / Android / HarmonyOS 三端行为一致）。用例使用独立的临时内存数据库。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「会话关闭 closeAsync」。程序挂载 sample 表、插入 id=2 并校验变更集非空，随后调用 closeAsync() 关闭会话。\n' +
            '2. 关闭后再向 sample 表插入 id=3 并查询总行数，确认会话已安全分离且数据库连接仍可正常读写。\n' +
            '3. 在「执行结果」核对 3 步日志与 PASS 结论。'}
        </Text>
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
