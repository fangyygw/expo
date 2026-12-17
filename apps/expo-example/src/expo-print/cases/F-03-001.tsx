import { StyleSheet, Text, View } from 'react-native';
import { Orientation, type OrientationType } from 'expo-print';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'Orientation 包含 portrait 和 landscape，两个字段与各自的名称一致。';

export default function PrintOrientationCase() {
  const { state, run } = useCaseResult();

  function verify() {
    const orientation: OrientationType = Orientation;
    if (orientation?.portrait !== 'portrait' || orientation.landscape !== 'landscape') {
      throw new Error('打印方向对象缺少正确的纵向或横向字段。');
    }
    return `portrait=${orientation.portrait}，landscape=${orientation.landscape}`;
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
          <Text style={styles.text}>{'1. 点击「读取 Orientation」。'}</Text>
          <Text style={styles.text}>
            {'2. 在 Result 核对 portrait 和 landscape 两个字段的实际值。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 结果同时显示 portrait=portrait、landscape=landscape。'}
          </Text>
          <Text style={styles.text}>{'• 这里只读取常量，屏幕方向和打印设置不改变。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取方向常量">
        <ActionButton label="读取 Orientation" onPress={() => void run(verify)} />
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
