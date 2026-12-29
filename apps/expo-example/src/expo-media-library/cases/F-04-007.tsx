import { Platform, Text } from 'react-native';
import { Album, Asset } from 'expo-media-library';
import { getErrorCode, withAlbum } from '../mediaFixtures';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '删除后找不到临时相册；HarmonyOS 不支持创建/删除用户相册（ERR_UNAVAILABLE）时提示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    try {
      return await withAlbum(async (album, title, remove) => {
        const samples = await album.getAssets();
        await remove(() => album.delete());
        if (Platform.OS === 'ios') await Asset.delete(samples);
        assertResult((await Album.get(title)) === null, '仍能查到刚删除的相册。');
        return '按名称查询返回 null。';
      });
    } catch (error) {
      if (error instanceof CaseConditionError && error.message.includes('Album.create')) {
        let deleteCode: string | undefined;
        try {
          await new Album('probe').delete();
        } catch (deleteError) {
          deleteCode = getErrorCode(deleteError);
        }
        assertResult(
          deleteCode === 'ERR_UNAVAILABLE',
          `预期 new Album('probe').delete() 抛出 ERR_UNAVAILABLE，实际：${String(deleteCode)}`
        );
        throw new CaseConditionError(
          `${error.message} 且已验证 new Album('probe').delete() 正确拒绝并返回 ERR_UNAVAILABLE。`
        );
      }
      throw error;
    }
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
