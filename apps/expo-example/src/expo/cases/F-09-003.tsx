import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const expected =
  'DOMException 携带 name/message/code（AbortError → 20）；structuredClone 深拷贝 Map/Set/Date/循环引用，且与原对象互不影响。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof DOMException === 'function', '全局缺少 DOMException。');
    const abort = new DOMException('stop', 'AbortError');
    steps.log(`new DOMException('stop','AbortError') → name=${abort.name} code=${abort.code} message=${abort.message}`);
    assertResult(abort.name === 'AbortError' && abort.message === 'stop', 'name/message 异常。');
    assertResult(abort.code === 20, `AbortError code=${abort.code}，预期 20。`);
    assertResult(abort instanceof Error, 'DOMException 应继承 Error。');
    const plain = new DOMException('x');
    steps.log(`默认 name → ${plain.name} · code=${plain.code}`);
    assertResult(plain.name === 'Error' && plain.code === 0, '默认 name/code 异常。');

    assertResult(typeof structuredClone === 'function', '全局缺少 structuredClone。');
    type Sample = { date: Date; map: Map<string, number>; set: Set<number>; nested: { list: number[] }; self?: Sample };
    const source: Sample = {
      date: new Date(1700000000000),
      map: new Map([['a', 1]]),
      set: new Set([1, 2]),
      nested: { list: [1, 2, 3] },
    };
    source.self = source;
    const copy = structuredClone(source);
    copy.nested.list.push(4);
    copy.map.set('b', 2);
    steps.log(
      `structuredClone → date=${copy.date instanceof Date ? copy.date.getTime() : 'x'} map=${copy.map.size} set=${copy.set.size} 循环=${copy.self === copy}`
    );
    assertResult(copy !== source && copy.self === copy, '循环引用未保留或未生成新对象。');
    assertResult(copy.date instanceof Date && copy.date.getTime() === 1700000000000, 'Date 拷贝异常。');
    assertResult(copy.set instanceof Set && copy.set.has(2), 'Set 拷贝异常。');
    assertResult(source.nested.list.length === 3 && source.map.size === 1, '修改副本影响了原对象。');
    steps.log('修改副本后原对象 list=3 map=1，互不影响');
    return `DOMException code=${abort.code} · structuredClone 深拷贝通过`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'expo 已安装 WinterCG 全局 DOMException 与 structuredClone。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 DOMException 与 structuredClone」。'}</Text>
          <Text style={styles.text}>{'2. 逐条核对步骤日志，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'DOMException / structuredClone'}>
        <ActionButton
          label={'核对 DOMException 与 structuredClone'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLog lines={steps.lines} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
