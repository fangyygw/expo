import { useState } from 'react';
import { Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { requireAlbumAccess } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Legacy.albumNeedsMigrationAsync 返回布尔值（iOS / HarmonyOS 固定返回 false）；Legacy.migrateAlbumIfNeededAsync 正常完成不报错。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const logs: string[] = [];
    const userAlbums = await Legacy.getAlbumsAsync({ includeSmartAlbums: false });
    const albums =
      userAlbums.length > 0
        ? userAlbums
        : await Legacy.getAlbumsAsync({ includeSmartAlbums: true });
    const target = albums[0];
    if (!target) {
      throw new CaseConditionError('当前至少需要一个可见相册以校验相册迁移接口。');
    }

    const needsMigration = await Legacy.albumNeedsMigrationAsync(target);
    assertResult(
      typeof needsMigration === 'boolean',
      `albumNeedsMigrationAsync 应返回布尔值，实际 ${String(needsMigration)}`
    );
    logs.push(`albumNeedsMigrationAsync("${target.title}")：${String(needsMigration)}`);

    await Legacy.migrateAlbumIfNeededAsync(target);
    logs.push(`migrateAlbumIfNeededAsync("${target.title}")：已执行完成`);

    setSteps(logs);
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS。需授予照片读取权限且至少存在一个可见相册。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「校验 Legacy 相册迁移接口」。'}</Text>
        <Text>{'2. 在「执行结果」核对 albumNeedsMigrationAsync 返回的布尔值及 migrateAlbumIfNeededAsync 执行状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy 相册迁移接口'}>
        <ActionButton
          label={'校验 Legacy 相册迁移接口'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(verify);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        {steps.map((step, index) => (
          <DataRow key={index} label={String(index + 1)} value={step} />
        ))}
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
