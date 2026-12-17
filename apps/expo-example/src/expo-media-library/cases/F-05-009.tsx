import { Text } from 'react-native';
import { Query } from 'expo-media-library';
import { requireReadAccess } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "limit(1) 只返回一项。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireReadAccess();
    const rows = await new Query().limit(1).exeForMetadata();
    assertResult(rows.length === 1, "返回项数：" + rows.length);
    return "返回项数：" + rows.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限，媒体库有可见图片。本用例只读，执行期间保持媒体库内容稳定。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「限制查询数量」，代码执行 Query.limit。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"限制查询数量"}>
        <ActionButton
          label={"限制查询数量"}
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
