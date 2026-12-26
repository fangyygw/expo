import { Platform, Text } from 'react-native';
import { AssetField, MediaType, Query } from 'expo-media-library';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  'iOS / HarmonyOS 校验宽度 within([160, 320]) 命中且 within([159, 320]) 排除；Android 因上游 EitherOfThree 参数限制改用 MEDIA_TYPE 校验。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withSample(async (asset) => {
      if (Platform.OS === 'android') {
        const matches = await new Query().within(AssetField.MEDIA_TYPE, [MediaType.IMAGE, MediaType.VIDEO]).exeForMetadata();
        const misses = await new Query().within(AssetField.MEDIA_TYPE, [MediaType.AUDIO]).exeForMetadata();
        const match = matches.find((item) => item.id === asset.id);
        assertResult(match?.width === 160, '匹配条件未查到 160 像素样例。');
        assertResult(!misses.some((item) => item.id === asset.id), '不匹配条件仍查到了样例。');
        return 'Android 上游 within 使用 EitherOfThree<MediaType, Long, Boolean>；MEDIA_TYPE=[IMAGE, VIDEO] 命中宽度 ' + match.width + '，[AUDIO] 已排除';
      }
      const matches = await new Query().within(AssetField.WIDTH, [160, 320]).exeForMetadata();
      const misses = await new Query().within(AssetField.WIDTH, [159, 320]).exeForMetadata();
      const match = matches.find((item) => item.id === asset.id);
      assertResult(match?.width === 160, '匹配条件未查到 160 像素样例。');
      assertResult(!misses.some((item) => item.id === asset.id), '不匹配条件仍查到了样例。');
      return '匹配宽度：' + match.width + '，不匹配条件中无样例';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许媒体库访问。程序使用内置 160 × 96 PNG，系统可能提示保存或删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证宽度筛选 within」保存 160 像素宽的内置图。"}</Text>
        <Text>{"2. 程序在 iOS / HarmonyOS 用 within(AssetField.WIDTH, [160, 320]) 与 within(AssetField.WIDTH, [159, 320]) 查询；在 Android 上改用 within(AssetField.MEDIA_TYPE, [IMAGE, VIDEO] / [AUDIO]) 查询并核对同一资产 ID。"}</Text>
        <Text>{"3. 查看「执行结果」中的宽度和排除结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证宽度筛选 within"}>
        <ActionButton
          label={"验证宽度筛选 within"}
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
