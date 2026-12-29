import { Platform, Text } from 'react-native';
import { Asset } from 'expo-media-library';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import {
  findReadableAlbum,
  getErrorCode,
  isCancelledByUser,
  requireReadAccess,
  sampleUri,
  withAlbum,
} from '../mediaFixtures';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS：移除后相册内找不到该资产，且整个媒体库仍能读取它；HarmonyOS：移除后相册内找不到该资产且数量恢复（单归属相册模型下移除资产会进入系统回收站）；Android：提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'android') {
      throw new CaseConditionError(
        '该 API（Album#removeAssets）仅在 iOS / HarmonyOS 支持（上游标为 @platform ios，HarmonyOS 通过 MediaAlbumChangeRequest.removeAssets 支持），Android 不适用。'
      );
    }
    try {
      return await withAlbum(async (album) => {
        const [sample] = await album.getAssets();
        assertResult(sample, '临时相册内缺少样例。');
        await album.removeAssets([sample]);
        try {
          const remaining = await album.getAssets();
          assertResult(!remaining.some((item) => item.id === sample.id), '样例还在相册中。');
          const photo = await new Asset(sample.id).getInfo();
          assertResult(photo.id === sample.id, '样例已从系统媒体库消失。');
          return '相册内找不到该 ID；媒体库可读取原资产。';
        } finally {
          await sample.delete();
        }
      });
    } catch (error) {
      if (error instanceof CaseConditionError && error.message.includes('Album.create')) {
        await requireReadAccess();
        const album = await findReadableAlbum();
        const before = (await album.getAssets()).length;
        let sample: Asset | undefined;
        let hasPrimaryError = false;
        let stillInLibrary = true;
        try {
          sample = await Asset.create(await sampleUri(), album);
          const afterAdd = await album.getAssets();
          assertResult(
            afterAdd.some((item) => item.id === sample!.id),
            '加入相册后未在目标相册中查到样例。'
          );
          await album.removeAssets([sample]);
          const remaining = await album.getAssets();
          assertResult(!remaining.some((item) => item.id === sample!.id), '样例还在相册中。');
          assertResult(
            remaining.length === before,
            `移除后相册资产数未恢复：${remaining.length}（预期 ${before}）`
          );
          try {
            const photo = await new Asset(sample.id).getInfo();
            assertResult(photo.id === sample.id, '样例已从系统媒体库消失。');
            return '相册内找不到该 ID；媒体库仍可读取原资产（已通过现有相册验证）。';
          } catch (infoError) {
            if (Platform.OS === 'ios') {
              throw infoError;
            }
            assertResult(
              getErrorCode(infoError) === 'ERR_ASSET_NOT_FOUND',
              `预期 ERR_ASSET_NOT_FOUND，实际：${String(infoError)}`
            );
            stillInLibrary = false;
            return `相册内已移除该 ID（相册数量 ${before} → ${before + 1} → ${remaining.length}）；HarmonyOS 单归属相册模型下移除资产会移入系统回收站。`;
          }
        } catch (innerError) {
          if (isCancelledByUser(innerError)) {
            throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
          }
          hasPrimaryError = true;
          throw innerError;
        } finally {
          if (sample && stillInLibrary) {
            try {
              await sample.delete();
            } catch (cleanupError) {
              if (!hasPrimaryError) {
                if (isCancelledByUser(cleanupError)) {
                  throw new CaseConditionError('用户取消了系统删除确认弹窗，测试样例可能仍保留在相册中。');
                }
                throw cleanupError;
              }
            }
          }
        }
      }
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS 与 HarmonyOS（Android 将判定为「条件不满足」）。允许照片读写权限；若平台不支持代码创建相册，需在系统相册中准备至少一个可见用户相册。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「从临时相册移除样例」。'}</Text>
        <Text>{'2. 在 iOS / HarmonyOS 上验证资产仅从相册移除、仍存在于媒体库；在 Android 上确认显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'从临时相册移除样例'}>
        <ActionButton
          label={'从临时相册移除样例'}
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
