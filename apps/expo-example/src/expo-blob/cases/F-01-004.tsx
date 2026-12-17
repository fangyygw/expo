import { StyleSheet, Text, View } from 'react-native';
import { Blob } from 'expo-blob';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '切片为「中」，大小 3 字节，类型为 text/plain。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const part = new Blob(['A中B']).slice(1, 4, 'TEXT/PLAIN');
    const result = await part.text();
    assertResult(
      result === '中' && part.size === 3 && part.type === 'text/plain',
      '切片内容、长度或类型有误'
    );
    return result + ' · ' + part.size + ' 字节 · ' + part.type;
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
          <Text style={styles.text}>{'1. 点击「切出「中」」。'}</Text>
          <Text style={styles.text}>{'2. 核对区间 [1, 4) 的文本、字节数和传入的 MIME。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'按 UTF-8 字节切片'}>
        <ActionButton
          label={'切出「中」'}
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
