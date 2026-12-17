import * as store from 'expo-secure-store';
import { withTestKey, verify } from '../testKey';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "写入前同步读取返回 null，写入后返回原始样本。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return withTestKey(async (key, sample) => {
      verify(store.getItem(key) === null, '空键应返回 null');
      await store.setItemAsync(key, sample);
      verify(store.getItem(key) === sample, '同步读回值不同');
      return '同步读取在写入前返回 null，写入后返回原始样本';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用带安全存储模块的示例宿主。页面自动生成临时键，样本为「中文-42」。普通同步读写不启用身份认证。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「同步读取临时键」。\n2. 在「执行结果」核对：写入前同步读取返回 null，写入后返回原始样本。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="同步读取临时键">
        <ActionButton
          label="同步读取临时键"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
