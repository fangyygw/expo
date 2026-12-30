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
          <Text style={styles.text}>
            {'仅支持 iOS 18+ 与 HarmonyOS（其他平台提示条件不满足）。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 保持文本 ABCDE，点击输入框获得焦点。'}</Text>
          <Text style={styles.text}>{'2. 点击「选中固定文本区间」，核对 BC 高亮。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'选中固定文本区间'}>
        <View style={styles.inputRow}>
          <View style={styles.inputWrap}>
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
          </View>
          <ActionButton
            label={'选中固定文本区间'}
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
