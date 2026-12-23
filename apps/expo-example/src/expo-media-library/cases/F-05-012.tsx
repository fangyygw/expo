import { Text } from 'react-native';
import { Query } from 'expo-media-library';
import { requireAlbumAccess, findReadableAlbum } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "筛选的资产 ID 均出现在所选相册的列表中。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireAlbumAccess();
    const album = await findReadableAlbum();
    const ids = new Set((await album.getAssets()).map((item) => item.id));
    const selected = await new Query().album(album).limit(5).exe();
    assertResult(selected.length === Math.min(ids.size, 5) && selected.every((item) => ids.has(item.id)), "结果包含相册外的资产或数量不符");
    return "相册资产：" + ids.size + "，本次查询：" + selected.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限。相册详情用例需要至少一个可读相册。本页只读。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「按相册限制查询」，代码执行 Query.album。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"按相册限制查询"}>
        <ActionButton
          label={"按相册限制查询"}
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
