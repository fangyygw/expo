import * as Brownfield from 'expo-brownfield';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '写入临时键后回读值完全一致，监听器收到变更事件，删除后回读返回 undefined。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const key = 'bf_qa_' + Date.now();
    const received: unknown[] = [];
    const sub = Brownfield.addSharedStateListener<number>(key, (event) => {
      received.push(event?.value);
    });
    try {
      Brownfield.setSharedStateValue(key, 42);
      const read1 = Brownfield.getSharedStateValue<number>(key);
      assertResult(read1 === 42, `写入 42 后回读异常：${String(read1)}`);

      Brownfield.setSharedStateValue(key, 99);
      await new Promise((r) => setTimeout(r, 120));
      const read2 = Brownfield.getSharedStateValue<number>(key);
      assertResult(read2 === 99, `更新 99 后回读异常：${String(read2)}`);
      assertResult(received.length >= 1, 'addSharedStateListener 未收到变更回调');
    } finally {
      sub.remove();
      Brownfield.deleteSharedState(key);
    }
    const afterDelete = Brownfield.getSharedStateValue<number>(key);
    assertResult(afterDelete === undefined, `删除后仍读到值：${String(afterDelete)}`);
    return `写入/回读：42 → 99 | 收到回调数：${received.length}（${JSON.stringify(received)}） | 删除后：undefined`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），仅操作随机临时键并在结束后清理。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证共享状态读写与监听」。'}</Text>
        <Text>{'2. 在 Result 中核对回读值、回调序列与删除清理结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="共享状态读写、变更监听与删除清理">
        <ActionButton
          label="验证共享状态读写与监听"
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
