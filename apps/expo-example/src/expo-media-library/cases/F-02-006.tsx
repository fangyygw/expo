import { Text } from 'react-native';
import { addListener } from 'expo-media-library';
import { waitForMediaEvent, withSample } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "首次保存至少收到一次回调，退订后再次保存，计数在 1 秒观察期内保持不变。";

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
      subscription.remove();
      const baseline = count;
      await withSample(async () => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        assertResult(count === baseline, '退订后仍收到了变更回调。');
        return '';
      });
      return '退订前确认收到 ' + before + ' 次回调，退订后再次保存的回调数为 0。';
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS，允许照片读写访问。调用 subscription.remove() 仅取消当前单个订阅。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「停止单个媒体变更订阅」。程序订阅变更并保存内置 PNG。退订用例会先确认能收到事件，再执行退订并保存第二张样例。"}</Text>
        <Text>2. 如果系统提示写入或删除，允许操作本用例新建的样例。查看「执行结果」。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"停止单个媒体变更订阅"}>
        <ActionButton
          label={"停止单个媒体变更订阅"}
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
