import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const expected =
  'FormData 的 append/get/getAll/has/set/delete/keys/values/entries/forEach 结果与 Web 标准一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof FormData === 'function', '全局缺少 FormData。');
    const form = new FormData();
    form.append('name', 'expo');
    form.append('tag', 'a');
    form.append('tag', 'b');
    steps.log(`append ×3 → get('name')=${String(form.get('name'))} getAll('tag')=[${form.getAll('tag').join(',')}]`);
    assertResult(form.get('name') === 'expo', 'get() 结果异常。');
    assertResult(form.getAll('tag').join(',') === 'a,b', 'getAll() 结果异常。');
    assertResult(form.has('tag') && !form.has('missing'), 'has() 结果异常。');
    assertResult(form.get('missing') === null, '缺失字段 get() 应返回 null。');

    form.set('tag', 'c');
    steps.log(`set('tag','c') → getAll('tag')=[${form.getAll('tag').join(',')}]`);
    assertResult(form.getAll('tag').join(',') === 'c', 'set() 未替换全部同名字段。');

    form.delete('name');
    steps.log(`delete('name') → has('name')=${form.has('name')}`);
    assertResult(!form.has('name'), 'delete() 后字段仍存在。');

    form.append('n', '1');
    const keys = Array.from(form.keys()).join(',');
    const values = Array.from(form.values()).map(String).join(',');
    const entries = Array.from(form.entries())
      .map(([key, value]) => `${key}=${String(value)}`)
      .join('&');
    const visited: string[] = [];
    form.forEach((value, key) => visited.push(`${key}:${String(value)}`));
    steps.log(`keys=[${keys}] values=[${values}]`);
    steps.log(`entries=${entries} · forEach=[${visited.join(',')}]`);
    assertResult(keys === 'tag,n' && values === 'c,1', 'keys()/values() 顺序或内容异常。');
    assertResult(entries === 'tag=c&n=1', 'entries() 结果异常。');
    assertResult(visited.join(',') === 'tag:c,n:1', 'forEach() 结果异常。');
    return `entries=${entries}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'expo 已为全局 FormData 安装 Web 标准方法补丁。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对 FormData 方法」。'}</Text>
          <Text style={styles.text}>{'2. 逐条核对步骤日志中的字段变化，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'FormData 方法'}>
        <ActionButton
          label={'核对 FormData 方法'}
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
