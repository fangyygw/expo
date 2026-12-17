import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { A } from '@expo/html-elements';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '每次点按触发一次 onPress；计数可以归零。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [count, setCount] = useState(0);

  async function verify() {
    setCount(0);
    return '已重置，请重新点按链接验证。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用不含 href 的本地测试链接，无需打开系统应用。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「重置点击计数」。'}</Text>
          <Text style={styles.text}>{'2. 点击预览里的「测试链接」。'}</Text>
          <Text style={styles.text}>{'3. 核对点击计数加 1，再点「重置点击计数」确认归零。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'链接组件的本地点击'}>
        <A onPress={() => setCount((previous) => previous + 1)} style={{ color: palette.signal }}>
          测试链接
        </A>
        <DataRow label="点击次数" value={String(count)} />
        <ActionButton
          label={'重置点击计数'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={count > 0} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
