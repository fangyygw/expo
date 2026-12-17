import { StyleSheet, Text, View } from 'react-native';
import { Blob } from 'expo-blob';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '改写前和重新读取均为 65,228,184,173,66；改写后的副本全为 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const blob = new Blob(['A中B']);
    const buffer = await blob.arrayBuffer();
    const copy = new Uint8Array(buffer);
    const before = copy.join(',');
    copy.fill(0);
    const after = new Uint8Array(await blob.arrayBuffer()).join(',');
    assertResult(
      buffer instanceof ArrayBuffer && before === '65,228,184,173,66' && after === before,
      '缓冲区或独立性校验失败'
    );
    return ['改写前：' + before, '改写副本：' + copy.join(','), '重新读取：' + after].join('\n');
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
          <Text style={styles.text}>{'1. 点击「读取并改写缓冲区」。'}</Text>
          <Text style={styles.text}>{'2. 查看改写前、改写后与重新读取的字节序列。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取独立缓冲区'}>
        <ActionButton
          label={'读取并改写缓冲区'}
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
