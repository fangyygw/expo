import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { A } from '@expo/html-elements';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette, DataRow } from '../../ui';

const expected = '点按 A 组件触发 onPress 使点击次数 >= 1，且支持点击「重置点击计数」归零。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [count, setCount] = useState(0);

  async function verify() {
    assertResult(typeof A === 'function', 'A 组件未正确导出');
    if (count === 0) {
      throw new CaseConditionError('请先点按下方蓝色「测试链接」至少 1 次，再点击「核对点击计数」。');
    }
    assertResult(count >= 1, '点击计数未递增');
    return `A 组件 onPress 回调已触发 ${count} 次，本地点击验证通过。`;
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
          <Text style={styles.text}>{'1. 点按下方蓝色「测试链接」至少 1 次，确认「点击次数」递增。'}</Text>
          <Text style={styles.text}>{'2. 点击「核对点击计数」，确认 Result 自动判定 PASS。'}</Text>
          <Text style={styles.text}>{'3. 可点击「重置点击计数」确认计数归零并重复验证。'}</Text>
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
        <ActionRow>
          <ActionButton
            label={'核对点击计数'}
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
          <ActionButton
            label={'重置点击计数'}
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => setCount(0)}
          />
        </ActionRow>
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
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
