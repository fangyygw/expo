import { Text } from 'react-native';
import { requireAlbumAccess, findReadableAlbum } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "现有相册有非空显示标题。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const album = await findReadableAlbum();
    const title = await album.getTitle();
    assertResult(typeof title === "string" && title.trim(), "相册标题为空");
    return "读取到非空相册标题，字符数：" + title.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限。相册详情用例需要至少一个可读相册。本页只读。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对相册标题」，代码执行 Album.getTitle。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对相册标题"}>
        <ActionButton
          label={"核对相册标题"}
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
