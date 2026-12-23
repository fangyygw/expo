import { Text } from 'react-native';
import { Album } from 'expo-media-library';
import { requireAlbumAccess } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "相册列表的每项都有非空 ID。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const albums = await Album.getAll();
    assertResult(Array.isArray(albums) && albums.every((item) => !!item.id), "相册数组或 ID 不符");
    return "相册数量：" + albums.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限。相册详情用例需要至少一个可读相册。本页只读。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「列出相册」，代码执行 Album.getAll。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"列出相册"}>
        <ActionButton
          label={"列出相册"}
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
