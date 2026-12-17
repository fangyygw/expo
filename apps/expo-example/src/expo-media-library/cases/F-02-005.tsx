import { Text } from 'react-native';
import { addListener } from 'expo-media-library';
import { waitForMediaEvent, withSample } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "保存内置 PNG 后收到至少一次媒体库变更回调。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let count = 0;
    const subscription = addListener(() => { count++; });
    try {
      const before = await withSample(async () => {
        await waitForMediaEvent(() => count);
        return count;
      });
      return '保存样例后收到 ' + before + ' 次回调。';
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Demo 页面，允许照片写入。移除全部订阅用例会清除该 Demo 进程的媒体库监听。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「接收媒体库变更」。程序订阅变更并保存内置 PNG。退订用例会先确认能收到事件，再执行退订并保存第二张样例。"}</Text>
        <Text>2. 如果系统提示写入或删除，允许操作本用例新建的样例。查看「执行结果」。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"接收媒体库变更"}>
        <ActionButton
          label={"接收媒体库变更"}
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
