import { StyleSheet, Text, View } from 'react-native';
import { hideAsync } from 'expo-splash-screen';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '两次调用均完成，返回 undefined，页面保持可操作。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const first = await hideAsync();
    const second = await hideAsync();
    assertResult(first === undefined && second === undefined, '隐藏方法返回值异常');
    return '第一次：' + String(first) + '\n第二次：' + String(second);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已启动并进入本页。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「执行 hideAsync」。'}</Text>
          <Text style={styles.text}>{'2. 在 Result 检查两次返回值，确认页面仍可操作。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'异步隐藏启动画面'}>
        <ActionButton
          label={'执行 hideAsync'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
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
