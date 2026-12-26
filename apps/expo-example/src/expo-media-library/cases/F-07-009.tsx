import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { requireReadAccess, withSample } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 端 Legacy.getMomentsAsync 返回时刻相册数组，Legacy.setAssetFavoriteAsync 往返返回 true；Android / HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `Legacy.getMomentsAsync 与 Legacy.setAssetFavoriteAsync 为 iOS 平台特有（@platform ios），当前平台（${Platform.OS}）不适用。`
      );
    }
    await requireReadAccess();
    const logs: string[] = [];

    const moments = await Legacy.getMomentsAsync();
    assertResult(Array.isArray(moments), 'getMomentsAsync 应返回数组');
    logs.push(`getMomentsAsync：共 ${moments.length} 个时刻`);

    await withSample(async (sample) => {
      const favorited = await Legacy.setAssetFavoriteAsync(sample.id, true);
      assertResult(favorited === true, 'setAssetFavoriteAsync(true) 应返回 true');
      const unfavorited = await Legacy.setAssetFavoriteAsync(sample.id, false);
      assertResult(unfavorited === true, 'setAssetFavoriteAsync(false) 应返回 true');
      logs.push('setAssetFavoriteAsync：true → false 均返回 true');
      return '';
    });

    setSteps(logs);
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 iOS（@platform ios）。需授予照片读写权限；Android / HarmonyOS 将直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「运行 Legacy iOS 专属接口」。'}</Text>
        <Text>{'2. 在 iOS 上核对时刻数组与收藏往返结果；在 Android / HarmonyOS 上确认显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy iOS 专属（时刻与收藏）'}>
        <ActionButton
          label={'运行 Legacy iOS 专属接口'}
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
