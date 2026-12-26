import { Text } from 'react-native';
import { Asset } from 'expo-media-library';
import {
  findReadableAlbum,
  getErrorCode,
  requireReadAccess,
  sampleUri,
  withAlbum,
} from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '添加单个和数组参数后，相册资产数量依次增加 1、2，测试结束后恢复清理。';

async function addPairAndAssert(album: Awaited<ReturnType<typeof findReadableAlbum>>) {
  const before = (await album.getAssets()).length;
  const uri = await sampleUri();
  const created: Asset[] = [];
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
    if (getErrorCode(error) === 'ERR_MEDIA_LIBRARY_CANCELED') {
      throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
    }
    throw error;
  } finally {
    if (created.length > 0) {
      try {
        await album.removeAssets(created);
      } catch {
        // Android may not support removeAssets; Asset.delete below removes the samples.
      }
      try {
        await Asset.delete(created);
      } catch (cleanupError) {
        if (getErrorCode(cleanupError) === 'ERR_MEDIA_LIBRARY_CANCELED') {
          throw new CaseConditionError('用户取消了系统删除确认弹窗，测试样例可能仍保留在相册中。');
        }
        throw cleanupError;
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
