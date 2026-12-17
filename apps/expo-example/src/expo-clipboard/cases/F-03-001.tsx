import { StyleSheet, Text, View } from 'react-native';
import { proveClipboardEvent } from '../clipboardCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '事件包含 plain-text，验证后解除订阅。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const types = await proveClipboardEvent();
    return '事件 contentTypes：' + types.join(', ');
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
            {'1. 点击「订阅并写入测试文本」，页面先注册监听，再写入带时间后缀的文本。'}
          </Text>
          <Text style={styles.text}>{'2. 等待 Result 回显事件中的 contentTypes。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 收到 plain-text 类型的事件。'}</Text>
          <Text style={styles.text}>{'• 事件完成或等待超时后会移除监听。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="订阅剪贴板事件">
        <ActionButton
          label="订阅并写入测试文本"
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
