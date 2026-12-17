import { StyleSheet, Text, View } from 'react-native';
import { Host, TextInput, useNativeState, type TextInputRef } from '@expo/ui';
import { useRef, useState } from 'react';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { awaitControl } from '../awaitControl';
const expected = '输入框获得焦点，isFocused() 返回 true。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<TextInputRef>(null);
  const value = useNativeState('ABCDE');
  const [focused, setFocused] = useState(false);
  async function verify() {
    if (!ref.current) throw new CaseConditionError('输入框还未挂载。');
    ref.current.focus();
    const focusedNow = await awaitControl(
      () => ref.current?.isFocused(),
      (value) => value === true,
      (value) => '等待聚焦超时，isFocused()：' + String(value)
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
          <Text style={styles.text}>{'1. 点击「通过 Ref 聚焦」。'}</Text>
          <Text style={styles.text}>{'2. 核对键盘出现、焦点回显变为「有焦点」。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'通过 Ref 聚焦'}>
        <Host matchContents style={{ width: '100%' }}>
          <TextInput
            ref={ref}
            value={value}
            placeholder="输入测试文本"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
        </Host>
        <DataRow label="焦点状态" value={focused ? '有焦点' : '无焦点'} />
        <ActionButton
          label={'通过 Ref 聚焦'}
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
