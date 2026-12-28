import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const input = 'https://user:pw@example.com:8080/a/b/../c?x=1&y=two#frag';
const expected =
  'URL 正确解析 protocol/host/port/pathname/search/hash 并支持相对解析；URLSearchParams 的 append/get/getAll/has/set/delete/sort/toString 结果正确。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    const url = new URL(input);
    steps.log(`protocol=${url.protocol} host=${url.host} port=${url.port}`);
    steps.log(`pathname=${url.pathname} search=${url.search} hash=${url.hash}`);
    assertResult(url.protocol === 'https:' && url.hostname === 'example.com', 'protocol/hostname 解析异常。');
    assertResult(url.port === '8080' && url.pathname === '/a/c', `port=${url.port} pathname=${url.pathname}`);
    assertResult(url.search === '?x=1&y=two' && url.hash === '#frag', 'search/hash 解析异常。');
    assertResult(url.username === 'user' && url.password === 'pw', 'username/password 解析异常。');

    const relative = new URL('../d?z=3', 'https://example.com/a/b/c');
    steps.log(`new URL('../d?z=3', base) → ${relative.href}`);
    assertResult(relative.href === 'https://example.com/a/d?z=3', `相对解析结果 ${relative.href}`);

    const params = new URLSearchParams('b=2&a=1');
    params.append('a', '3');
    steps.log(`append('a','3') → getAll('a')=[${params.getAll('a').join(',')}]`);
    assertResult(params.getAll('a').join(',') === '1,3', 'getAll 结果异常。');
    params.set('c', '空 格');
    params.delete('b');
    params.sort();
    const serialized = params.toString();
    steps.log(`set/delete/sort → ${serialized}`);
    assertResult(params.has('c') && !params.has('b') && params.get('a') === '1', 'has/get 结果异常。');
    assertResult(serialized === 'a=1&a=3&c=%E7%A9%BA+%E6%A0%BC', `toString 结果 ${serialized}`);

    url.searchParams.append('k', 'v');
    steps.log(`url.searchParams.append('k','v') → ${url.search}`);
    assertResult(url.search.endsWith('&k=v'), 'URL.searchParams 未同步到 search。');
    return `URL 解析正确 · 相对解析=${relative.href} · 参数=${serialized}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'expo 已安装 WinterCG 全局 URL / URLSearchParams。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「解析 URL 与查询参数」。'}</Text>
          <Text style={styles.text}>{'2. 逐条核对步骤日志中的字段与序列化结果，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'URL / URLSearchParams'}>
        <Text style={styles.text}>{input}</Text>
        <ActionButton
          label={'解析 URL 与查询参数'}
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
