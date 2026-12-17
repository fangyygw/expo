import { StyleSheet, Text, View } from 'react-native';
import { getFieldItemPosition } from '@expo/ui';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '一行返回 only；三行依次返回 leading、middle、trailing。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const only = getFieldItemPosition(0, 1);
    const rows = [0, 1, 2].map((index) => getFieldItemPosition(index, 3)).join(', ');
    assertResult(only === 'only' && rows === 'leading, middle, trailing', '行位置与输入不符');
    return '单行：' + only + '\n三行：' + rows;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用本页内置样本，可在真机反复测试。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对分组行位置」。'}</Text>
          <Text style={styles.text}>{'2. 查看单行和三行的返回顺序。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对分组行位置'}>
        <ActionButton
          label={'核对分组行位置'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
