import { useState } from 'react';
import { Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { isCancelledByUser, requireReadAccess, sampleUri } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Legacy.createAssetAsync / saveToLibraryAsync / getAssetsAsync / getAssetInfoAsync / deleteAssetsAsync 全部按预期执行并完成清理。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    await requireReadAccess();
    const logs: string[] = [];
    const uri = await sampleUri();
    const toDelete: string[] = [];

    try {
      const created = await Legacy.createAssetAsync(uri);
      toDelete.push(created.id);
      assertResult(
        Boolean(created.id) && created.width === 160 && created.height === 96,
        `createAssetAsync 返回异常：${JSON.stringify(created)}`
      );
      logs.push(`createAssetAsync：尺寸 ${created.width} × ${created.height}`);

      const info = await Legacy.getAssetInfoAsync(created.id);
      assertResult(
        info && info.id === created.id && typeof info.localUri === 'string',
        `getAssetInfoAsync 返回异常：${JSON.stringify(info)}`
      );
      logs.push(`getAssetInfoAsync：已读取 localUri 与元数据（exif=${typeof info.exif}）`);

      const page = await Legacy.getAssetsAsync({
        first: 10,
        mediaType: [Legacy.MediaType.photo],
        sortBy: [[Legacy.SortBy.creationTime, false]],
      });
      assertResult(
        Array.isArray(page.assets) && typeof page.totalCount === 'number' && typeof page.hasNextPage === 'boolean',
        `getAssetsAsync 返回分页结构异常：${JSON.stringify(page)}`
      );
      logs.push(`getAssetsAsync：assets=${page.assets.length}，totalCount=${page.totalCount}，hasNextPage=${String(page.hasNextPage)}`);

      const startedAt = Date.now() - 2000;
      const beforeIds = new Set(page.assets.map((item) => item.id));
      await Legacy.saveToLibraryAsync(uri);
      const afterPage = await Legacy.getAssetsAsync({
        first: 20,
        mediaType: [Legacy.MediaType.photo],
        createdAfter: startedAt,
        sortBy: [[Legacy.SortBy.creationTime, false]],
      });
      const savedCopies = afterPage.assets.filter(
        (item) => !beforeIds.has(item.id) && item.width === 160 && item.height === 96
      );
      for (const item of savedCopies) {
        toDelete.push(item.id);
      }
      assertResult(savedCopies.length >= 1, 'saveToLibraryAsync 后未在 createdAfter 查询中发现新样例');
      logs.push(`saveToLibraryAsync：已保存并在 createdAfter 查询中定位 ${savedCopies.length} 张样例`);

      const uniqueToDelete = Array.from(new Set(toDelete));
      const deleted = await Legacy.deleteAssetsAsync(uniqueToDelete);
      assertResult(deleted === true, `deleteAssetsAsync 应返回 true，实际 ${String(deleted)}`);
      logs.push(`deleteAssetsAsync：已清理 ${uniqueToDelete.length} 张测试样例`);
      toDelete.length = 0;

      setSteps(logs);
      return logs.join('\n');
    } catch (error) {
      if (isCancelledByUser(error)) {
        setSteps(logs);
        throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
      }
      setSteps(logs);
      throw error;
    } finally {
      if (toDelete.length > 0) {
        try {
          await Legacy.deleteAssetsAsync(Array.from(new Set(toDelete)));
        } catch {
          // Best-effort cleanup.
        }
      }
    }
  }

  async function saveDirect() {
    const uri = await sampleUri();
    try {
      await Legacy.saveToLibraryAsync(uri);
      const line = 'saveToLibraryAsync：已通过系统保存确认弹窗将内置 PNG 样例写入相册（无需读取权限）';
      setSteps([line]);
      return line;
    } catch (error) {
      if (isCancelledByUser(error)) {
        const line = '用户取消了系统保存确认弹窗。';
        setSteps([line]);
        throw new CaseConditionError(line);
      }
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS。需授予媒体库读写权限；未授权或取消弹窗将显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「运行 Legacy 资产增删查」。'}</Text>
        <Text>{'2. 程序依次执行 createAssetAsync、getAssetInfoAsync、getAssetsAsync、saveToLibraryAsync（含 createdAfter 校验）和 deleteAssetsAsync。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy 资产创建、查询、详情与删除'}>
        <ActionButton
          label={'运行 Legacy 资产增删查'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(verify);
          }}
        />
        <ActionButton
          label={'仅保存样例到相册（无需读取权限，系统弹窗确认）'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(saveDirect);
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
