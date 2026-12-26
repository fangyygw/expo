import * as API from 'expo-sqlite';
import { Platform, Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { temporaryName } from '../sqliteFixtures';

const expected =
  'defaultDatabaseDirectory 为非空沙箱路径，支持自定义子目录建库读写并清理，db.options 与 db.nativeDatabase 均有效；bundledExtensions 为合法对象（HarmonyOS 为空对象 {}）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const logs: string[] = [];
    const dir = API.defaultDatabaseDirectory;
    assertResult(typeof dir === 'string' && dir.length > 0, 'defaultDatabaseDirectory 为空或非字符串。');
    logs.push('1. defaultDatabaseDirectory = ' + dir);

    const customDir = dir.replace(/\/+$/, '') + '/expo-sqlite-custom-dir';
    const name = temporaryName();
    const db = await API.openDatabaseAsync(name, { useNewConnection: true }, customDir);
    try {
      assertResult(
        db.options != null &&
          typeof db.options === 'object' &&
          db.options.useNewConnection === true,
        'db.options 对象缺失或 useNewConnection 不匹配。'
      );
      assertResult(db.nativeDatabase != null, 'db.nativeDatabase 句柄为空。');
      await db.execAsync("CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT); INSERT INTO meta VALUES ('dir', 'custom')");
      const row = await db.getFirstAsync<{ v: string }>("SELECT v FROM meta WHERE k = 'dir'");
      assertResult(row?.v === 'custom', '自定义目录数据库读写失败。');
      logs.push(
        '2. 自定义目录建库并回读 meta.v = ' +
          row.v +
          '（path=' +
          db.databasePath +
          '，options.useNewConnection=' +
          String(db.options.useNewConnection) +
          '，nativeDatabase 已就绪）'
      );
    } finally {
      await db.closeAsync();
      await API.deleteDatabaseAsync(name, customDir);
    }

    const reopened = await API.openDatabaseAsync(name, { useNewConnection: true }, customDir);
    try {
      const checkTable = await reopened.getFirstAsync(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'meta'"
      );
      assertResult(checkTable === null, '自定义目录 deleteDatabaseAsync 未清理干净。');
      logs.push('3. 清理后重开核验：meta 表已不存在');
    } finally {
      await reopened.closeAsync();
      await API.deleteDatabaseAsync(name, customDir);
    }

    const extensions = API.bundledExtensions;
    assertResult(
      extensions != null && typeof extensions === 'object' && !Array.isArray(extensions),
      'bundledExtensions 不是合法对象。'
    );
    const extKeys = Object.keys(extensions);
    if (String(Platform.OS) === 'harmony') {
      assertResult(extKeys.length === 0, 'HarmonyOS 预期 bundledExtensions 为空对象。');
      logs.push('4. bundledExtensions = {}（HarmonyOS 禁用了原生动态扩展，符合预期）');
    } else {
      logs.push('4. bundledExtensions keys = ' + JSON.stringify(extKeys));
    }

    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在示例应用中运行。用例在默认数据库目录的子目录中创建并清理临时数据库。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {'1. 点击「核验常量与自定义目录」。\n' +
            '2. 程序自动检查 defaultDatabaseDirectory、在自定义子目录建库读写并删除清理，同时核对 bundledExtensions 常量。\n' +
            '3. 在「执行结果」核对 4 步日志与 PASS 结论。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核验常量与自定义目录">
        <ActionButton
          label="核验常量与自定义目录"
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
