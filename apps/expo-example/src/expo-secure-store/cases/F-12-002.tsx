import * as store from 'expo-secure-store';
import { withTestKey, verify } from '../testKey';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "同一测试键的读回值与写入值完全相同。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return withTestKey(async (key, sample) => {
      await store.setItemAsync(key, sample);
      verify((await store.getItemAsync(key)) === sample, '异步写入后的值不同');
      return '异步写入完成，读回值与样本相同';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用带安全存储模块的示例宿主。页面自动生成临时键，样本为「中文-42」。普通同步读写不启用身份认证。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「异步写入中文样本」。\n2. 在「执行结果」核对：同一测试键的读回值与写入值完全相同。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="异步写入中文样本">
        <ActionButton
          label="异步写入中文样本"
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
