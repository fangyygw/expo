import { Platform, Text } from 'react-native';
import { Asset } from 'expo-media-library';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import {
  findReadableAlbum,
  getErrorCode,
  requireReadAccess,
  sampleUri,
  withAlbum,
} from '../mediaFixtures';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS / HarmonyOS：移除后相册内没有该资产，但整个媒体库仍能读取它；Android 提示条件不满足。';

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
        let sample: Asset | undefined;
        try {
          sample = await Asset.create(await sampleUri());
          await album.add(sample);
          await album.removeAssets([sample]);
          const remaining = await album.getAssets();
          assertResult(!remaining.some((item) => item.id === sample!.id), '样例还在相册中。');
          const photo = await new Asset(sample.id).getInfo();
          assertResult(photo.id === sample.id, '样例已从系统媒体库消失。');
          return '相册内找不到该 ID；媒体库可读取原资产（已通过现有相册验证）。';
        } catch (innerError) {
          if (getErrorCode(innerError) === 'ERR_MEDIA_LIBRARY_CANCELED') {
            throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
          }
          throw innerError;
        } finally {
          if (sample) {
            try {
              await sample.delete();
            } catch (cleanupError) {
              if (getErrorCode(cleanupError) === 'ERR_MEDIA_LIBRARY_CANCELED') {
                throw new CaseConditionError('用户取消了系统删除确认弹窗，测试样例可能仍保留在相册中。');
              }
              throw cleanupError;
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
