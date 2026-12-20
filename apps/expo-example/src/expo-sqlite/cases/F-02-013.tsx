import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected =
  String(Platform.OS) === 'harmony'
    ? '条件不满足：HarmonyOS 仅提供 remoteOnly 模式的 Hrana HTTP 远程连接，不支持嵌入式 libSQL 本地副本 syncLibSQL；前置核验调用安全拒绝且不影响本地连接。'
    : '普通内存 SQLite 没有远端可同步，接口拒绝或报告不可用；本地查询可继续。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      let rejectedMessage = '';
      try {
        await db.syncLibSQL();
      } catch (error) {
        rejectedMessage = error instanceof Error ? error.message : String(error);
      }
      assertResult(rejectedMessage.length > 0, '本地连接调用 syncLibSQL 未被拒绝。');
      const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM sample');
      assertResult(row?.id === 1, '本地连接在错误后不可用。');

      if (String(Platform.OS) === 'harmony') {
        throw new CaseConditionError(
          'SQLiteDatabase.syncLibSQL 仅适用于启用嵌入式 libSQL 本地副本同步的环境；HarmonyOS 当前仅支持 libSQL remoteOnly: true 的 Hrana HTTP 远程连接（见用例 F-01-005），不提供原生嵌入式副本同步（已前置核验调用 syncLibSQL 安全拒绝 "' +
            rejectedMessage +
            '" 且本地查询 id=1 仍正常）。'
        );
      }

      return '1. 调用 syncLibSQL 拒绝：' + rejectedMessage + '\n2. 本地样例表仍可查询 id = ' + row.id;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在示例应用中运行。用例使用独立的临时内存库。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「验证本地库同步边界」。程序创建隔离内存库并调用 db.syncLibSQL()。\n' +
            '2. 核验接口安全拒绝且原本地连接仍可正常查询。\n' +
            '3. 在「执行结果」查看结论（HarmonyOS 应进入「条件不满足」并说明不支持嵌入式副本同步的原因）。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'验证本地库同步边界'}>
        <ActionButton
          label={'验证本地库同步边界'}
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
