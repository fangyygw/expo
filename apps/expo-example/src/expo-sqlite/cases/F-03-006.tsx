import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { withDatabase } from '../sqliteFixtures';

const expected =
  String(Platform.OS) === 'harmony'
    ? '条件不满足：loadExtensionAsync 仅支持 Android / iOS / macOS / tvOS；HarmonyOS 编译启用了 SQLITE_OMIT_LOAD_EXTENSION，调用会安全拒绝且不影响原连接。'
    : '不存在的扩展文件被拒绝，连接仍能查询。';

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
      const row = await db.getFirstAsync<{ id: number }>('SELECT id FROM sample');
      assertResult(row?.id === 1, '扩展加载失败影响了数据库连接。');

      if (String(Platform.OS) === 'harmony') {
        assertResult(
          rejectedMessage.includes('disabled'),
          'HarmonyOS 预期抛出扩展禁用错误，实际：' + rejectedMessage
        );
        throw new CaseConditionError(
          'SQLiteDatabase.loadExtensionAsync 为 Android / iOS / macOS / tvOS 平台能力；HarmonyOS 端因动态库安全限制启用了 SQLITE_OMIT_LOAD_EXTENSION，原生动态扩展已禁用（已前置核验调用安全抛出 "' +
            rejectedMessage +
            '" 且原数据库连接仍可正常查询 id=1）。'
        );
      }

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
            '3. 在「执行结果」查看结论（HarmonyOS 应进入「条件不满足」并说明系统限制）。'}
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
