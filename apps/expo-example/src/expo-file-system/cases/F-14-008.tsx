import { Platform, Text } from 'react-native';
import * as API from 'expo-file-system';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '同步移动后旧路径消失且内容保留。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('需要支持沙箱文件系统的原生设备。');
    }
    const root = new API.Directory(API.Paths.cache, 'expo-example-f-14-008-' + Date.now());
    try {
      root.create();
      const file = new API.File(root, 'sample.txt');
      file.create();
      file.write('abc');
      const prior = new API.File(file.uri);
      const target = new API.File(root, 'moved.txt');
      file.moveSync(target);
      assertResult(!prior.exists && file.uri === target.uri && target.textSync() === 'abc', expected);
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
        <Text>1. 点击「File.moveSync」，页面自动同步把 sample.txt 移到 moved.txt。</Text>
        <Text>2. 在 Result 中核对：同步移动后旧路径消失且内容保留。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="File.moveSync">
        <ActionButton
          label="File.moveSync"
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
