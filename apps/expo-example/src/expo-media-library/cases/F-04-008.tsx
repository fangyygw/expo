import { Text } from 'react-native';
import { Asset } from 'expo-media-library';
import {
  findReadableAlbum,
  isCancelledByUser,
  requireReadAccess,
  sampleUri,
  withAlbum,
} from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '添加单个和数组参数后，相册资产数量依次增加 1、2，测试结束后恢复清理。';

async function addPairAndAssert(album: Awaited<ReturnType<typeof findReadableAlbum>>) {
  const beforeAssets = await album.getAssets();
  const before = beforeAssets.length;
  const beforeIds = new Set(beforeAssets.map((item) => item.id));
  const uri = await sampleUri();
  const created: Asset[] = [];
  let primaryError: unknown = undefined;
  let hasPrimaryError = false;
  try {
    const first = await Asset.create(uri);
    created.push(first);
    const second = await Asset.create(uri);
    created.push(second);
    await album.add(first);
    const one = (await album.getAssets()).length;
    assertResult(one === before + 1, `单项添加后的相册资产数：${one}（预期 ${before + 1}）`);
    await album.add([second]);
    const two = (await album.getAssets()).length;
    assertResult(two === before + 2, `数组添加后的相册资产数：${two}（预期 ${before + 2}）`);
    return `相册资产数量：${before} → ${one} → ${two}`;
  } catch (error) {
    if (isCancelledByUser(error)) {
      throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
    }
    primaryError = error;
    hasPrimaryError = true;
    throw error;
  } finally {
    if (created.length > 0) {
      let addedInAlbum: Asset[] = [];
      try {
        addedInAlbum = (await album.getAssets()).filter((item) => !beforeIds.has(item.id));
      } catch {
        // Ignore query error during best-effort cleanup.
      }
      try {
        await album.removeAssets(addedInAlbum.length > 0 ? addedInAlbum : created);
      } catch {
        // Android may not support removeAssets; Asset.delete below removes the samples.
      }
      const candidates = new Map<string, Asset>();
      for (const item of [...created, ...addedInAlbum]) {
        candidates.set(item.id, item);
      }
      const toDelete: Asset[] = [];
      for (const item of candidates.values()) {
        try {
          await new Asset(item.id).getInfo();
          toDelete.push(item);
        } catch {
          // Already removed/trashed (e.g. HarmonyOS single-owner album removal).
        }
      }
      if (toDelete.length > 0) {
        try {
          await Asset.delete(toDelete);
        } catch (cleanupError) {
          if (!hasPrimaryError) {
            if (isCancelledByUser(cleanupError)) {
              throw new CaseConditionError('用户取消了系统删除确认弹窗，测试样例可能仍保留在相册中。');
            }
            throw cleanupError;
          }
          void primaryError;
        }
      }
    }
  }
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    try {
      return await withAlbum(async (album) => addPairAndAssert(album));
    } catch (error) {
      if (error instanceof CaseConditionError && error.message.includes('Album.create')) {
        await requireReadAccess();
        const album = await findReadableAlbum();
        return await addPairAndAssert(album);
      }
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS。允许照片读写访问；若平台不支持代码创建相册（Album.create 不可用），需提前在系统相册中准备至少一个可见用户相册。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「向临时相册添加样例」，依次调用 album.add(asset) 与 album.add([asset])。'}</Text>
        <Text>{'2. 若系统提示写入或删除，请允许操作本用例新建的样例，并在「执行结果」核对数量递增与清理结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'向临时相册添加样例'}>
        <ActionButton
          label={'向临时相册添加样例'}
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
