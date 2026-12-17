import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { proveClipboardRemoval } from '../clipboardCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '解除后旧监听无回调，新对照监听仍收到事件。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return await proveClipboardRemoval((subscription) =>
      Clipboard.removeClipboardListener(subscription)
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'请使用测试剪贴板内容。写入操作会替换当前剪贴板。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {
              '1. 点击「测试模块退订方法」。页面先写入一次文本确认旧监听生效，调用 removeClipboardListener，再写入另一条。'
            }
          </Text>
          <Text style={styles.text}>{'2. 等待 Result 对比旧监听和对照监听。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 退订后的旧监听不再收到第二次事件。'}</Text>
          <Text style={styles.text}>
            {'• 独立对照监听能收到事件，说明测试确实触发了剪贴板变化。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="调用兼容退订方法">
        <ActionButton
          label="测试模块退订方法"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
