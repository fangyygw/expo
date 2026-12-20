import { Platform, Text } from 'react-native';
import { getErrorCode, withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = '收藏后回读 true，取消后回读 false（HarmonyOS 需 API 26+，低于 API 26 时提示条件不满足）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'android' && Number(Platform.Version) < 30) {
      throw new CaseConditionError('Android 修改资产收藏状态需 Android 11+（API 30+）。');
    }
    return withSample(async (asset) => {
      try {
        await asset.setFavorite(true);
      } catch (error) {
        if (getErrorCode(error) === 'ERR_MEDIA_FAVORITE_API') {
          throw new CaseConditionError(
            'HarmonyOS 修改资产收藏状态需要系统 API 26+（MediaAssetChangeRequest.setFavorite），当前设备系统版本不支持。'
          );
        }
        throw error;
      }
      const enabled = await asset.getFavorite();
      assertResult(enabled === true, '收藏后仍为 false');
      await asset.setFavorite(false);
      const disabled = await asset.getFavorite();
      assertResult(disabled === false, '取消后仍为 true');
      return '收藏：' + enabled + '，取消：' + disabled;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'允许媒体库访问。程序使用内置 160 × 96 PNG，系统可能提示保存或删除。HarmonyOS 上收藏写入需要 API 26+。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「切换样例收藏」，代码执行 Asset.setFavorite(true) 与 setFavorite(false)。'}</Text>
        <Text>{'2. 在「执行结果」核对实际返回和判定；若 HarmonyOS 设备低于 API 26，确认显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'切换样例收藏'}>
        <ActionButton
          label={'切换样例收藏'}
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
