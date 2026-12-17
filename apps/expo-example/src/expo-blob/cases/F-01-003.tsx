import { StyleSheet, Text, View } from 'react-native';
import { Blob } from 'expo-blob';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 Uint8Array，字节顺序为 0,1,127,255。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const bytes = await new Blob([Uint8Array.of(0, 1, 127, 255)]).bytes();
    assertResult(
      bytes instanceof Uint8Array && bytes.join(',') === '0,1,127,255',
      '字节内容或类型不匹配'
    );
    return 'Uint8Array · ' + bytes.length + ' 字节\n' + bytes.join(',');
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
          <Text style={styles.text}>{'1. 点击「读取字节数组」。'}</Text>
          <Text style={styles.text}>{'2. 核对 result 中的 Uint8Array 长度和四个字节。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取字节数组'}>
        <ActionButton
          label={'读取字节数组'}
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
