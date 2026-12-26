import { useState } from 'react';
import { Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { getErrorCode, requireReadAccess, sampleUri, waitForMediaEvent } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Legacy.addListener 在保存后收到至少一次回调，removeSubscription 与 removeAllListeners 后在 1 秒观察期内不再收到回调。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    await requireReadAccess();
    const logs: string[] = [];
    const uri = await sampleUri();
    let count = 0;
    const sub1 = Legacy.addListener(() => {
      count++;
    });

    try {
      const first = await Legacy.createAssetAsync(uri);
      try {
        await waitForMediaEvent(() => count);
        logs.push(`addListener：首次保存后收到 ${count} 次回调`);
      } finally {
        await Legacy.deleteAssetsAsync([first.id]);
      }

      Legacy.removeSubscription(sub1);
      const afterRemoveSingle = count;
      const second = await Legacy.createAssetAsync(uri);
      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        assertResult(count === afterRemoveSingle, 'removeSubscription 后仍收到回调');
        logs.push('removeSubscription：退订后 1 秒内回调增量 = 0');
      } finally {
        await Legacy.deleteAssetsAsync([second.id]);
      }

      let countAll = 0;
      Legacy.addListener(() => {
        countAll++;
      });
      const third = await Legacy.createAssetAsync(uri);
      try {
        await waitForMediaEvent(() => countAll);
        logs.push(`重新订阅后收到 ${countAll} 次回调`);
      } finally {
        await Legacy.deleteAssetsAsync([third.id]);
      }

      Legacy.removeAllListeners();
      const afterRemoveAll = countAll;
      const fourth = await Legacy.createAssetAsync(uri);
      try {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        assertResult(countAll === afterRemoveAll, 'removeAllListeners 后仍收到回调');
        logs.push('removeAllListeners：清空监听后 1 秒内回调增量 = 0');
      } finally {
        await Legacy.deleteAssetsAsync([fourth.id]);
      }

      setSteps(logs);
      return logs.join('\n');
    } catch (error) {
      if (getErrorCode(error) === 'ERR_MEDIA_LIBRARY_CANCELED') {
        setSteps(logs);
        throw new CaseConditionError('用户取消了系统保存或删除确认弹窗。');
      }
      setSteps(logs);
      throw error;
    } finally {
      Legacy.removeSubscription(sub1);
      Legacy.removeAllListeners();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS。需授予照片读写权限；本用例结束时会清理所有测试样例并移除监听器。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「运行 Legacy 事件订阅校验」。'}</Text>
        <Text>{'2. 程序依次验证 addListener、removeSubscription 与 removeAllListeners，每次保存都会自动删除样例。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy 媒体库事件监听与退订'}>
        <ActionButton
          label={'运行 Legacy 事件订阅校验'}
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
