import { StyleSheet, Text, View } from 'react-native';
import { Blob } from 'expo-blob';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '显示 A中B，3 个字符、5 字节。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const blob = new Blob(['A中B']);
    const result = await blob.text();
    assertResult(result === 'A中B' && blob.size === 5, '文本或 UTF-8 字节数不符');
    return result + ' · ' + result.length + ' 个字符 · ' + blob.size + ' 字节';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用内置文本「A中B」或用例中的固定字节，无需文件权限。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「解码中英文文本」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result，同时显示文本字符数与 Blob 字节数。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取 UTF-8 文本'}>
        <ActionButton
          label={'解码中英文文本'}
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
