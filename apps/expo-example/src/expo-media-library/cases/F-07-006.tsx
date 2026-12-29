import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { getErrorCode, requireAlbumAccess, sampleUri } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Legacy.getAlbumsAsync({ includeSmartAlbums: true })、getAlbumAsync、addAssetsToAlbumAsync、removeAssetsFromAlbumAsync 正常工作；createAlbumAsync / deleteAlbumsAsync 在不支持平台上抛 ERR_UNAVAILABLE 并显示条件不满足。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const logs: string[] = [];

    const allAlbums = await Legacy.getAlbumsAsync({ includeSmartAlbums: true });
    assertResult(
      Array.isArray(allAlbums) && allAlbums.every((item) => Boolean(item.id) && typeof item.title === 'string'),
      'getAlbumsAsync({ includeSmartAlbums: true }) 返回格式异常'
    );
    logs.push(`getAlbumsAsync({ includeSmartAlbums: true })：共 ${allAlbums.length} 个相册`);

    const userAlbums = await Legacy.getAlbumsAsync({ includeSmartAlbums: false });
    logs.push(`getAlbumsAsync({ includeSmartAlbums: false })：共 ${userAlbums.length} 个用户相册`);

    const lookupTarget = userAlbums[0] ?? allAlbums[0];
    if (lookupTarget) {
      const found = await Legacy.getAlbumAsync(lookupTarget.title);
      assertResult(found !== null && found.title === lookupTarget.title, 'getAlbumAsync 未命中已存在相册');
      const missing = await Legacy.getAlbumAsync('Expo-legacy-missing-' + Date.now());
      assertResult(missing === null, 'getAlbumAsync 查询不存在相册应返回 null');
      logs.push('getAlbumAsync：命中现有相册，不存在标题返回 null');
    } else {
      logs.push('getAlbumAsync：当前无可见相册，跳过同名命中校验');
    }

    let sample: Legacy.Asset | undefined;
    let createdAlbum: Legacy.Album | undefined;
    let albumApiUnavailable = false;
    try {
      sample = await Legacy.createAssetAsync(await sampleUri());
      const title = 'ExpoLegacy-' + Date.now();
      try {
        createdAlbum = await Legacy.createAlbumAsync(title, sample.id);
        assertResult(
          Boolean(createdAlbum.id) && createdAlbum.title === title,
          `createAlbumAsync 返回异常：${JSON.stringify(createdAlbum)}`
        );
        logs.push(`createAlbumAsync：已创建临时相册 ${title}`);

        const added = await Legacy.addAssetsToAlbumAsync([sample.id], createdAlbum.id);
        assertResult(added === true, 'addAssetsToAlbumAsync 应返回 true');
        logs.push('addAssetsToAlbumAsync：返回 true');

        if (Platform.OS !== 'android') {
          const removed = await Legacy.removeAssetsFromAlbumAsync([sample.id], createdAlbum.id);
          assertResult(removed === true, 'removeAssetsFromAlbumAsync 应返回 true');
          logs.push('removeAssetsFromAlbumAsync：返回 true');
        }

        const deleted = await Legacy.deleteAlbumsAsync([createdAlbum.id], true);
        assertResult(deleted === true, 'deleteAlbumsAsync 应返回 true');
        createdAlbum = undefined;
        logs.push('deleteAlbumsAsync：已删除临时相册');
      } catch (albumError) {
        if (getErrorCode(albumError) !== 'ERR_UNAVAILABLE') {
          throw albumError;
        }
        albumApiUnavailable = true;
        logs.push('createAlbumAsync：抛出 ERR_UNAVAILABLE（当前平台不支持创建相册）');

        let deleteCode: string | undefined;
        try {
          await Legacy.deleteAlbumsAsync([lookupTarget?.id ?? 'probe']);
        } catch (delError) {
          deleteCode = getErrorCode(delError);
        }
        assertResult(
          deleteCode === 'ERR_UNAVAILABLE',
          `deleteAlbumsAsync 预期 ERR_UNAVAILABLE，实际 ${String(deleteCode)}`
        );
        logs.push('deleteAlbumsAsync：已确认抛出 ERR_UNAVAILABLE');

        const existingUserAlbum = userAlbums[0];
        if (existingUserAlbum) {
          const beforePage = await Legacy.getAssetsAsync({
            album: existingUserAlbum.id,
            first: 200,
          });
          const beforeIds = new Set(beforePage.assets.map((item) => item.id));
          const added = await Legacy.addAssetsToAlbumAsync([sample.id], existingUserAlbum.id);
          assertResult(added === true, 'addAssetsToAlbumAsync 应返回 true');
          const afterAdd = await Legacy.getAssetsAsync({
            album: existingUserAlbum.id,
            first: 200,
          });
          const addedIds = afterAdd.assets
            .filter((item) => !beforeIds.has(item.id))
            .map((item) => item.id);
          assertResult(addedIds.length > 0, 'addAssetsToAlbumAsync 后目标相册中未查到新增资产');
          const removed = await Legacy.removeAssetsFromAlbumAsync(addedIds, existingUserAlbum.id);
          assertResult(removed === true, 'removeAssetsFromAlbumAsync 应返回 true');
          const afterRemove = await Legacy.getAssetsAsync({
            album: existingUserAlbum.id,
            first: 200,
          });
          assertResult(
            addedIds.every((rid) => !afterRemove.assets.some((item) => item.id === rid)),
            'removeAssetsFromAlbumAsync 后新增资产仍留在目标相册中'
          );
          logs.push('已借用现有用户相册完成 addAssetsToAlbumAsync 与 removeAssetsFromAlbumAsync 校验');
        } else {
          logs.push('当前无用户相册，跳过 addAssetsToAlbumAsync / removeAssetsFromAlbumAsync 校验');
        }
      }
    } catch (error) {
      if (getErrorCode(error) === 'ERR_MEDIA_LIBRARY_CANCELED') {
        setSteps(logs);
        throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
      }
      setSteps(logs);
      throw error;
    } finally {
      if (createdAlbum) {
        try {
          await Legacy.deleteAlbumsAsync([createdAlbum.id], true);
        } catch {
          // Best-effort cleanup.
        }
      }
      if (sample) {
        try {
          await Legacy.deleteAssetsAsync([sample.id]);
        } catch {
          // Best-effort cleanup.
        }
      }
    }

    setSteps(logs);
    if (albumApiUnavailable) {
      throw new CaseConditionError(
        `已完成 Legacy 相册查询与成员管理验证；当前平台（${Platform.OS}）的 createAlbumAsync / deleteAlbumsAsync 返回 ERR_UNAVAILABLE。`
      );
    }
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS。需授予完整照片读写权限；在不支持代码创建相册的平台，建议提前在系统图库准备一个用户相册以验证成员增删。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「运行 Legacy 相册与成员管理」。'}</Text>
        <Text>{'2. 程序调用 getAlbumsAsync({ includeSmartAlbums: true })、getAlbumAsync、createAlbumAsync、addAssetsToAlbumAsync、removeAssetsFromAlbumAsync 与 deleteAlbumsAsync。'}</Text>
        <Text>{'3. 若系统提示保存或删除，请允许操作本页新建样例，并在「执行结果」核对逐步日志。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy 相册查询与成员管理'}>
        <ActionButton
          label={'运行 Legacy 相册与成员管理'}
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
