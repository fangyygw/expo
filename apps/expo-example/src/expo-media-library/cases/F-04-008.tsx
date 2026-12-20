import { Text } from 'react-native';
import {
  findReadableAlbum,
  isHarmony,
  requireReadAccess,
  withAlbum,
  withSample,
} from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '添加单个和数组参数后，相册资产数量依次增加 1、2，测试结束后恢复清理。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (isHarmony) {
      await requireReadAccess();
      const album = await findReadableAlbum();
      const before = (await album.getAssets()).length;
      return withSample(async (first) =>
        withSample(async (second) => {
          try {
            await album.add(first);
            const one = (await album.getAssets()).length;
            assertResult(one === before + 1, '单项添加后的相册资产数：' + one + '（预期 ' + (before + 1) + '）');
            await album.add([second]);
            const two = (await album.getAssets()).length;
            assertResult(two === before + 2, '数组添加后的相册资产数：' + two + '（预期 ' + (before + 2) + '）');
            return '相册资产数量：' + before + ' → ' + one + ' → ' + two;
          } finally {
            try {
              await album.removeAssets([first, second]);
            } catch {
              // Deletion of sample assets also removes them from albums.
            }
          }
        })
      );
    }

    return withAlbum(async (album) =>
      withSample(async (first) =>
        withSample(async (second) => {
          await album.add(first);
          const one = await album.getAssets();
          assertResult(one.length === 2, '单项添加后的相册资产数：' + one.length);
          await album.add([second]);
          const two = await album.getAssets();
          assertResult(two.length === 3, '数组添加后的相册资产数：' + two.length);
          return '相册资产数量：1 → ' + one.length + ' → ' + two.length;
        })
      )
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {isHarmony
            ? '允许照片读写访问，并在系统「图库」中至少准备一个用户相册（HarmonyOS 不支持代码创建相册，本用例直接向现有用户相册添加样例并在结束后移除清理）。'
            : '允许照片访问，宿主需要支持创建及删除媒体相册。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「向临时相册添加样例」，依次调用 album.add(asset) 与 album.add([asset])。'}</Text>
        <Text>{'2. 若系统提示写入或删除，请允许操作本用例新建的样例，查看「执行结果」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'向临时相册添加样例'}>
        <ActionButton
          label={'向临时相册添加样例'}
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
