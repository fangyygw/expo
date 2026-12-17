import { StyleSheet, Text, View } from 'react-native';
import { Blob } from 'expo-blob';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '流正常结束，合并顺序为 65,228,184,173,66，总长 5 字节。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const reader = new Blob(['A中B']).stream().getReader();
    const output: number[] = [];
    let chunks = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assertResult(value instanceof Uint8Array && value.length > 0, '流返回了无效分块');
        output.push(...value);
        chunks += 1;
      }
    } finally {
      reader.releaseLock();
    }
    assertResult(output.join(',') === '65,228,184,173,66', '流内容不匹配');
    return '分块：' + chunks + '\n流已结束，共 ' + output.length + ' 字节\n' + output.join(',');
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
          <Text style={styles.text}>{'1. 点击「读取全部分块」。'}</Text>
          <Text style={styles.text}>{'2. 查看分块数、合并字节与流结束状态。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'逐块读取流'}>
        <ActionButton
          label={'读取全部分块'}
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
