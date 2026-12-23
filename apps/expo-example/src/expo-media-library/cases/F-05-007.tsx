import { Platform, Text } from 'react-native';
import { AssetField, Query } from 'expo-media-library';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "结果中包含内置图片资产，回读宽度为 160。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withSample(async (asset) => {
      const query =
        Platform.OS === 'android'
          ? new Query().gte(AssetField.WIDTH, 160).lte(AssetField.WIDTH, 160)
          : new Query().eq(AssetField.WIDTH, 160);
      const value = (await query.exe()).find((item) => item.id === asset.id);
      assertResult(value && (await value.getWidth()) === 160, '结果缺少样例或宽度错误');
      return '找到样例资产，宽度 160';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许媒体库访问。程序使用内置 160 × 96 PNG，系统可能提示保存或删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询样例资产对象」，代码执行 Query.exe。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询样例资产对象"}>
        <ActionButton
          label={"查询样例资产对象"}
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
