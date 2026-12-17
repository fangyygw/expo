import { Text } from 'react-native';
import * as API from 'expo-video';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回非负整数，单位为字节。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const bytes = API.getCurrentVideoCacheSize();
    assertResult(Number.isSafeInteger(bytes) && bytes >= 0, '非法缓存大小：' + bytes);
    return bytes + ' 字节';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已安装支持查询缓存的 Expo Video 原生模块。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「getCurrentVideoCacheSize」，页面自动读取当前视频缓存占用的字节数。</Text>
        <Text>2. 在 Result 中核对：返回非负整数，单位为字节。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="getCurrentVideoCacheSize">
        <ActionButton
          label="getCurrentVideoCacheSize"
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
