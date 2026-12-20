import { Platform, Text } from 'react-native';
import { Album, Asset } from 'expo-media-library';
import { withAlbum } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "删除后找不到临时相册。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withAlbum(async (album, title, deleted) => {
      const samples = await album.getAssets();
      await album.delete();
      if (Platform.OS === 'ios') await Asset.delete(samples);
      assertResult((await Album.get(title)) === null, '仍能查到刚删除的相册。');
      deleted();
      return '按名称查询返回 null。';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许照片访问，宿主需要支持创建及删除用户相册。HarmonyOS 公开 PhotoAccessHelper 不支持三方应用创建或删除用户相册（仅系统应用可用），HarmonyOS 上将提示「条件不满足」。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「删除单个临时相册」。代码用内置 PNG 创建本次专用相册，执行目标操作，并清理本次创建的数据。"}</Text>
        <Text>2. 如果系统提示写入或删除，允许操作本用例新建的样例。查看「执行结果」。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"删除单个临时相册"}>
        <ActionButton
          label={"删除单个临时相册"}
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
