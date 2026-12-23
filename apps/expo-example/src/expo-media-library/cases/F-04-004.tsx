import { Text } from 'react-native';
import { requireAlbumAccess, findReadableAlbum } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "相册资产列表的每项都有非空 ID。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const album = await findReadableAlbum();
    const assets = await album.getAssets();
    assertResult(Array.isArray(assets) && assets.every((item) => !!item.id), "相册资产列表或 ID 不符");
    return "相册资产数量：" + assets.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限。相册详情用例需要至少一个可读相册。本页只读。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「列出一个相册的资产」，代码执行 Album.getAssets。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"列出一个相册的资产"}>
        <ActionButton
          label={"列出一个相册的资产"}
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
