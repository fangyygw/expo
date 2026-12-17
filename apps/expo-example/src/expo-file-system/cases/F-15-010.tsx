import { Platform, Text } from 'react-native';
import * as API from 'expo-file-system';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '句柄可读取文件大小，关闭后文件仍存在。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('需要支持沙箱文件系统的原生设备。');
    }
    const root = new API.Directory(API.Paths.cache, 'expo-example-f-15-010-' + Date.now());
    try {
      root.create();
      const file = new API.File(root, 'sample.txt');
      file.create();
      file.write('abc');
      const handle = file.open();
      try {
        assertResult(handle.size === 3, '句柄文件大小应为 3。');
      } finally {
        handle.close();
      }
      assertResult(file.exists, expected);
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
        <Text>1. 点击「File.open」，页面自动打开长度为 3 字节的临时文件句柄。</Text>
        <Text>2. 在 Result 中核对：句柄可读取文件大小，关闭后文件仍存在。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="File.open">
        <ActionButton
          label="File.open"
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
