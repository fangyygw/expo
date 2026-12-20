import { StyleSheet, Text, View } from 'react-native';
import { isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { Platform } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '三次结果均为布尔值。鸿蒙当前返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const values = Array.from({ length: 3 }, () => isGlassEffectAPIAvailable());
    assertResult(
      values.every((v) => typeof v === 'boolean' && values[0] === v),
      '能力标记格式异常或不一致'
    );
    if (String(Platform.OS) === 'harmony')
      assertResult(values[0] === false, '鸿蒙返回了意外的能力标记');
    return `连续 3 次查询 isGlassEffectAPIAvailable()：${values.join(', ')}（平台：${String(Platform.OS)}）`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用鸿蒙真机。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询玻璃 API 可用性」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 的三个值，以及鸿蒙设备的预期返回值。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'玻璃 API 可用性'}>
        <ActionButton
          label={'查询玻璃 API 可用性'}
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
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
