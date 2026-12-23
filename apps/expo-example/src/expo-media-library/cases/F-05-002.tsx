import { Platform, Text } from 'react-native';
import { AssetField, MediaType, Query } from 'expo-media-library';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "返回的样例宽度在 160、320 两个候选值内。 不匹配的边界条件会排除样例。";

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
        <Text>{"2. 程序分别用 within(AssetField.WIDTH, [160, 320]) 与 within(AssetField.WIDTH, [159, 320]) 查询媒体元数据，核对同一资产 ID 是否出现。"}</Text>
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
