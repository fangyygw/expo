import { Platform, Text } from 'react-native';
import * as API from 'expo-video';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '负数和小数均返回 RangeError，缓存大小未改变。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('此用例校验 HarmonyOS 的缓存大小参数规则。');
    }
    const before = API.getCurrentVideoCacheSize();
    for (const size of [-1, 0.5]) {
      try {
        await API.setVideoCacheSizeAsync(size);
      } catch (error) {
        if (error instanceof RangeError) continue;
        throw error;
      }
      throw new Error('接受了非法参数 ' + size);
    }
    const after = API.getCurrentVideoCacheSize();
    assertResult(after === before, '缓存大小发生变化。');
    return '两个非法参数均被拒绝，缓存仍为 ' + after + ' 字节。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已安装 HarmonyOS 示例应用。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「setVideoCacheSizeAsync」，页面自动依次提交 -1 和 0.5，比较调用前后的缓存占用。</Text>
        <Text>2. 在 Result 中核对：负数和小数均返回 RangeError，缓存大小未改变。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="setVideoCacheSizeAsync">
        <ActionButton
          label="setVideoCacheSizeAsync"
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
