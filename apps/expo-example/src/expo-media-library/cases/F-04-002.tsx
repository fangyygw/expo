import { Text } from 'react-native';
import { Album } from 'expo-media-library';
import { requireAlbumAccess, findReadableAlbum } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "已存在的标题可以查到同名相册，随机不存在的标题返回 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const existing = await findReadableAlbum();
    const title = await existing.getTitle();
    const match = await Album.get(title);
    const missing = await Album.get("Expo-demo-missing-" + Date.now());
    assertResult(match && (await match.getTitle()) === title && missing === null, "标题查找结果不符");
    return "同名查找命中；随机标题返回 null";
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限。相册详情用例需要至少一个可读相册。本页只读。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「按名称查找相册」，代码执行 Album.get。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"按名称查找相册"}>
        <ActionButton
          label={"按名称查找相册"}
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
