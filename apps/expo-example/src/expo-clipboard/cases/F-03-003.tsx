import { StyleSheet, Text, View } from 'react-native';
import { proveClipboardRemoval } from '../clipboardCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '之前的订阅停止接收，新订阅能收到事件。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return await proveClipboardRemoval((subscription) => subscription.remove());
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
              '1. 点击「测试订阅对象退订」。先验证旧监听能收到事件，再通过订阅对象的 remove() 退订并写入新文本。'
            }
          </Text>
          <Text style={styles.text}>{'2. 查看最终的对照结果。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 旧监听退订后无新增事件。'}</Text>
          <Text style={styles.text}>{'• 对照监听仍收到事件，测试结束后关闭监听。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="调用订阅对象 remove">
        <ActionButton
          label="测试订阅对象退订"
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
