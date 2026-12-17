import { Text } from 'react-native';
import { Asset, Query } from 'expo-media-library';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "删除前可读取样例，删除后的媒体列表中找不到该 ID。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withSample(async (asset, deleted) => {
      const before = await new Asset(asset.id).getInfo();
      assertResult(before.id === asset.id, '删除前不能读取样例资产。');
      await Asset.delete([asset]);
      const remaining = await new Query().exeForMetadata();
      assertResult(!remaining.some((item) => item.id === asset.id), '删除后依然可以查询到样例。');
      deleted();
      return '本页生成的 1 项已删除。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许媒体库访问。程序使用内置 160 × 96 PNG，系统可能提示保存或删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「按列表删除一个测试资产」，代码执行 Asset.delete。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"按列表删除一个测试资产"}>
        <ActionButton
          label={"按列表删除一个测试资产"}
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
