import { Platform, Text } from 'react-native';
import * as API from 'expo-file-system';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '新文件存在且名称正确。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('需要支持沙箱文件系统的原生设备。');
    }
    const root = new API.Directory(API.Paths.cache, 'expo-example-f-13-003-' + Date.now());
    try {
      root.create();
      const child = root.createFile('example.txt', 'text/plain');
      assertResult(child.exists && child.name === 'example.txt', expected);
      return expected;
    } finally {
      if (root.exists) root.delete();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>示例应用可读写沙箱缓存目录。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「Directory.createFile」，页面自动在临时目录中创建 example.txt。</Text>
        <Text>2. 在 Result 中核对：新文件存在且名称正确。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="Directory.createFile">
        <ActionButton
          label="Directory.createFile"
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
