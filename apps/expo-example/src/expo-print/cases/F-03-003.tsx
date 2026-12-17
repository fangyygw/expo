import { StyleSheet, Text, View } from 'react-native';
import { Orientation } from 'expo-print';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

export default function PrintLandscapeCase() {
  const { state, run } = useCaseResult();

  function verify() {
    const value = Orientation?.landscape;
    if (value !== 'landscape') throw new Error(`横向方向值异常：${String(value)}`);
    return value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'Demo 可加载 expo-print，无需连接打印机。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取横向方向值」。'}</Text>
          <Text style={styles.text}>{'2. 在 Result 查看 Orientation.landscape 的回显。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 回显精确为 landscape。'}</Text>
          <Text style={styles.text}>{'• 不需要生成 PDF 或连接打印机。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="横向方向值">
        <ActionButton label="读取横向方向值" onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="返回 landscape。" state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
