import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected = '不存在的扩展文件被拒绝，连接仍能查询。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withDatabase(async (db) => {
      let rejectedMessage = '';
      try {
        await db.loadExtensionAsync('/expo-demo-missing-extension', 'sqlite3_expo_demo_init');
      } catch (error) {
        rejectedMessage = error instanceof Error ? error.message : String(error);
      }
      assertResult(rejectedMessage.length > 0, '非法扩展加载未被拒绝。');
      assertResult(
        !rejectedMessage.includes('Native SQLite extensions are disabled'),
        '预期调用原生 SQLite 动态扩展加载并返回底层错误，实际：' + rejectedMessage
      );
      const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM sample');
      assertResult(row?.id === 1, '扩展加载失败影响了数据库连接。');

      return '1. 调用 loadExtensionAsync 拒绝：' + rejectedMessage + '\n2. 回读 sample.id = ' + row.id;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在示例应用中运行。用例使用独立的临时内存库。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「loadExtensionAsync」。程序自动创建临时内存库并尝试调用 db.loadExtensionAsync。\n' +
            '2. 核验异常捕获后数据库连接仍可正常查询。\n' +
            '3. 在「执行结果」核对原生拒绝信息与回读结果，确认自动判定为 PASS。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'loadExtensionAsync'}>
        <ActionButton
          label={'loadExtensionAsync'}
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
