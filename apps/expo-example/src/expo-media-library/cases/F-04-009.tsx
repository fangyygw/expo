import { Platform, Text } from 'react-native';
import { Asset } from 'expo-media-library';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { withAlbum } from '../mediaFixtures';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '仅 iOS：移除后相册内没有该资产，但整个媒体库仍能读取它；HarmonyOS / Android 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError('该 API（Album.removeAssets）为 iOS 平台特有（@platform ios），HarmonyOS / Android 不适用。');
    }
    return withAlbum(async (album) => {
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
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 iOS（Expo SDK 57 将 Album.removeAssets 标为 @platform ios）。HarmonyOS / Android 将直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「从临时相册移除样例」。'}</Text>
        <Text>{'2. 在 iOS 上验证资产仅从相册移除仍存在于媒体库；在 HarmonyOS 上确认显示「条件不满足」。'}</Text>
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
