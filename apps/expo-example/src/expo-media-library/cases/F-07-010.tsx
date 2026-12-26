import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { requireReadAccess, withSample } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android 端 Legacy.getAssetContentUriAsync 返回 content:// 开头的 URI 字符串；iOS / HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      throw new CaseConditionError(
        `Legacy.getAssetContentUriAsync 为 Android 平台特有（@platform android），当前平台（${Platform.OS}）不适用。`
      );
    }
    await requireReadAccess();
    const logs: string[] = [];

    await withSample(async (sample) => {
      const contentUri = await Legacy.getAssetContentUriAsync(sample.id);
      assertResult(
        typeof contentUri === 'string' && contentUri.startsWith('content://'),
        `getAssetContentUriAsync 返回异常：${String(contentUri)}`
      );
      logs.push(`getAssetContentUriAsync：${contentUri}`);
      return '';
    });

    setSteps(logs);
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android（@platform android）。需授予照片读写权限；iOS / HarmonyOS 将直接判定为「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「运行 Legacy Android content URI」。'}</Text>
        <Text>{'2. 在 Android 上核对返回 content:// URI；在 iOS / HarmonyOS 上确认显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy Android 专属（content URI）'}>
        <ActionButton
          label={'运行 Legacy Android content URI'}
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
