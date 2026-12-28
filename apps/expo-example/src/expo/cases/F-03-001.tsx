import { StyleSheet, Text, View } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '鸿蒙开发包返回 false，其他宿主至少返回布尔值。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = isRunningInExpoGo();
    assertResult(
      typeof value === 'boolean' && (String(Platform.OS) !== 'harmony' || value === false),
      '宿主标记异常'
    );
    return 'isRunningInExpoGo()：' + value;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 Demo 样本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「识别当前 Expo 宿主」。'}</Text>
          <Text style={styles.text}>{'2. 对照 Result 中的返回值或事件与下方预期。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'识别当前 Expo 宿主'}>
        <ActionButton
          label={'识别当前 Expo 宿主'}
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
