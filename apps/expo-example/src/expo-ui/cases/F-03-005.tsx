import { StyleSheet, Text, View } from 'react-native';
import { Host, TextInput, useNativeState, type TextInputRef } from '@expo/ui';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { awaitControl } from '../awaitControl';
const expected = '选区为 [1,3)，高亮 BC。';
export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<TextInputRef>(null);
  const value = useNativeState('ABCDE');
  const [focused, setFocused] = useState(false);
  const selection = useNativeState({ start: 0, end: 0 });
  async function verify() {
    if (!ref.current) throw new CaseConditionError('输入框还未挂载。');
    const os = String(Platform.OS);
    const isIos18Plus = os === 'ios' && parseInt(String(Platform.Version), 10) >= 18;
    const isHarmony = os === 'harmony';
    if (!isIos18Plus && !isHarmony) {
      throw new CaseConditionError(
        `TextInputRef#setSelection() 仅支持 iOS 18+ 与 HarmonyOS（@platform ios 18.0+），当前平台（${os}）上游未实现该接口。跨平台文本控制请使用 value（useNativeState）、clear()、focus()、blur() 与 isFocused()。`
      );
    }
    if (value.get() !== 'ABCDE') throw new CaseConditionError('请将样本恢复为 ABCDE。');
    if (!ref.current.isFocused()) throw new CaseConditionError('请先点输入框获得焦点。');
    await ref.current.setSelection(1, 3);
    const actual = await awaitControl(
      () => selection.get(),
      (value) => value.start === 1 && value.end === 3,
      (value) => '选区与预期不符：' + JSON.stringify(value)
    );
    return (
      '选区：[' +
      actual.start +
      ',' +
      actual.end +
      ')\n文本：' +
      value.get().slice(actual.start, actual.end)
    );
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
          <Text style={styles.text}>
            {'1. 在 iOS 18+ 或 HarmonyOS 上，将输入框保留为 ABCDE，并点击输入框使它获得焦点。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「选中固定文本区间」，观察第 2、第 3 个字符是否高亮；Android 与 iOS 18 以下将提示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'选中固定文本区间'}>
        <Host matchContents style={{ width: '100%' }}>
          <TextInput
            ref={ref}
            value={value}
            selection={selection}
            placeholder="输入测试文本"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
        </Host>
        <DataRow label="焦点状态" value={focused ? '有焦点' : '无焦点'} />
        <ActionButton
          label={'选中固定文本区间'}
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
