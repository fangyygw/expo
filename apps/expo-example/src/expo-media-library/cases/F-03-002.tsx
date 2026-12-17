import { Text } from 'react-native';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "返回相册数组，每项有非空 ID；未归入相册时允许为空。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withSample(async (asset) => {
      const value = await asset.getAlbums();
      assertResult(Array.isArray(value) && value.every((album) => typeof album.id === "string" && album.id.length > 0), '实际：' + JSON.stringify(value));
      return JSON.stringify(value);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许媒体库访问。程序使用内置 160 × 96 PNG，系统可能提示保存或删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「列出样例所属相册」，代码执行 Asset.getAlbums。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"列出样例所属相册"}>
        <ActionButton
          label={"列出样例所属相册"}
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
