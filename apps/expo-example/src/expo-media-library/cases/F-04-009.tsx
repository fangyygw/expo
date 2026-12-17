import { Text } from 'react-native';
import { Asset } from 'expo-media-library';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { withAlbum } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "移除后相册内没有该资产，但整个媒体库仍能读取它。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('Expo SDK 57 将此操作标为 iOS 专用。');
    return withAlbum(async (album) => {
      const [sample] = await album.getAssets();
      assertResult(sample, '临时相册内缺少样例。');
      await album.removeAssets([sample]);
      try {
        const remaining = await album.getAssets();
        assertResult(!remaining.some((item) => item.id === sample.id), '样例还在相册中。');
        const photo = await new Asset(sample.id).getInfo();
        assertResult(photo.id === sample.id, '样例已从系统媒体库消失。');
        return '相册内找不到该 ID；媒体库可读取原资产。';
      } finally {
        await sample.delete();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许照片访问，宿主需要支持创建及删除媒体相册。鸿蒙原生模块暂未提供创建相册入口。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「从临时相册移除样例」。代码用内置 PNG 创建本次专用相册，执行目标操作，并清理本次创建的数据。"}</Text>
        <Text>2. 如果系统提示写入或删除，允许操作本用例新建的样例。查看「执行结果」。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"从临时相册移除样例"}>
        <ActionButton
          label={"从临时相册移除样例"}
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
