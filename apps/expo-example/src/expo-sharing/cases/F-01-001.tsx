import { StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回布尔值，false 表示设备当前不可分享。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const available = await Sharing.isAvailableAsync();
    if (typeof available !== 'boolean') throw new Error('系统分享未返回布尔值。');
    return '分享服务可用：' + available;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在测试设备上使用内置图片或专门的入站分享样本。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询系统分享服务」。'}</Text>
          <Text style={styles.text}>{'2. 在 Result 查看「分享服务可用」的布尔值。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回 true 或 false。'}</Text>
          <Text style={styles.text}>{'• 此操作只检查能力，不打开系统分享面板。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查系统分享服务">
        <ActionButton
          label="查询系统分享服务"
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
