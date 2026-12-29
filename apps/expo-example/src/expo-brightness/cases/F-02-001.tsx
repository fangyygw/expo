import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const available = await Brightness.isAvailableAsync();
    if (typeof available !== 'boolean') throw new Error('未返回布尔值。');
    if (Platform.OS !== 'web' && !available) throw new Error('当前设备返回 isAvailableAsync() === false，预期为 true。');
    return `isAvailableAsync() → ${available}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询亮度能力」。'}</Text>
          <Text style={styles.text}>
            {'2. 在 Result 查看 isAvailableAsync() 返回的 true 或 false。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回布尔值；true 表示模块可用。'}</Text>
          <Text style={styles.text}>{'• 这个检查只查询能力，不更改屏幕亮度或权限。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查亮度能力">
        <ActionButton
          label="查询亮度能力"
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
