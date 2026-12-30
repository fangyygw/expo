import { StyleSheet, Text, View } from 'react-native';
import { Host, TextInput, useNativeState, type TextInputRef } from '@expo/ui';
import { useRef, useState } from 'react';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { awaitControl } from '../awaitControl';
const expected = '输入框失去焦点，isFocused() 返回 false。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<TextInputRef>(null);
  const value = useNativeState('ABCDE');
  const [focused, setFocused] = useState(false);
  async function verify() {
    if (!ref.current) throw new CaseConditionError('输入框还未挂载。');
    if (!ref.current.isFocused()) throw new CaseConditionError('请先点输入框让它获得焦点。');
    ref.current.blur();
    const focusedNow = await awaitControl(
      () => ref.current?.isFocused(),
      (value) => value === false,
      (value) => '等待取消焦点超时，isFocused()：' + String(value)
    );
    return 'isFocused()：' + String(focusedNow);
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
          <Text style={styles.text}>{'1. 先点输入框，确认焦点为「有焦点」。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「通过 Ref 取消焦点」，查看键盘收起和焦点回显。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'通过 Ref 取消焦点'}>
        <View style={styles.inputRow}>
          <View style={styles.inputWrap}>
            <Host matchContents style={{ width: '100%' }}>
              <TextInput
                ref={ref}
                value={value}
                placeholder="输入测试文本"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
            </Host>
          </View>
          <ActionButton
            label={'通过 Ref 取消焦点'}
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
        </View>
        <DataRow label="焦点状态" value={focused ? '有焦点' : '无焦点'} />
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
  inputRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  inputWrap: { flex: 1 },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
