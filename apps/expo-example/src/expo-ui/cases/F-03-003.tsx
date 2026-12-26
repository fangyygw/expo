import { StyleSheet, Text, View } from 'react-native';
import { Host, TextInput, useNativeState, type TextInputRef } from '@expo/ui';
import { useRef, useState } from 'react';

import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
const expected = '输入框为空且文本长度为 0。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<TextInputRef>(null);
  const value = useNativeState('ABCDE');
  const [focused, setFocused] = useState(false);
  async function verify() {
    if (!ref.current) throw new CaseConditionError('输入框还未挂载。');
    if (value.get().length === 0) throw new CaseConditionError('请先输入一些测试文字。');
    ref.current.clear();
    const deadline = Date.now() + 800;
    while (value.get() !== '' && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 25));
    }
    assertResult(value.get() === '', '可观察状态没有清空');
    return '当前文本长度：' + value.get().length;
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
          <Text style={styles.text}>{'1. 在输入框保留或输入一段文字。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「通过 Ref 清空内容」，核对占位提示和 Result 的文本长度。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'通过 Ref 清空内容'}>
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
          label={'通过 Ref 清空内容'}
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
