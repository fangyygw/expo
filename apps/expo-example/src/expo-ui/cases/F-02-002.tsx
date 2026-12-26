import { StyleSheet, Text, View } from 'react-native';
import { Host, TextInput, useNativeState } from '@expo/ui';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '写入后 get() 和 value 都返回「已更新」，且输入框显示该文本。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const value = useNativeState('初始文本');
  async function verify() {
    const before = value.get();
    value.set('已更新');
    const deadline = Date.now() + 800;
    while (value.get() !== '已更新' && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 25));
    }
    assertResult(value.get() === '已更新' && value.value === '已更新', '读取值与写入不一致');
    return '写入前：' + before + '\n写入后：' + value.get();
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
          <Text style={styles.text}>{'1. 在输入框中键入任意字符。'}</Text>
          <Text style={styles.text}>
            {
              '2. 点击「写入并读回可观察状态」，核对 Result 中的原值与新值，并看输入框是否同步为「已更新」。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'写入并读回可观察状态'}>
        <Host matchContents style={{ width: '100%' }}>
          <TextInput value={value} placeholder="输入测试文本" />
        </Host>
        <ActionButton
          label={'写入并读回可观察状态'}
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
