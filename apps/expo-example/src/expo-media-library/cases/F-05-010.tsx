import { Text } from 'react-native';
import { Query } from 'expo-media-library';
import { requireReadAccess } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError } from '../../registry';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "偏移 1 的首项与同条件下前两项的第二项 ID 相同。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireReadAccess();
    const first = await new Query().limit(2).exeForMetadata();
    if (first.length < 2) throw new CaseConditionError("媒体库至少需要两项可见资产。");
    const shifted = await new Query().offset(1).limit(1).exeForMetadata();
    assertResult(shifted.length === 1 && shifted[0]?.id === first[1]?.id, "偏移结果与原列表第二项不同");
    return "偏移后返回 1 项，资产 ID 与原第二项一致";
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限，媒体库有可见图片。本用例只读，执行期间保持媒体库内容稳定。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证查询偏移」，代码执行 Query.offset。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证查询偏移"}>
        <ActionButton
          label={"验证查询偏移"}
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
