import { StyleSheet, Text, View } from 'react-native';
import { getRandomBytes } from 'expo-crypto';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '结果为 32 字节的 Uint8Array；预览值余下可随运行变化。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const bytes = getRandomBytes(32);
    assertResult(bytes instanceof Uint8Array && bytes.length === 32, '随机字节长度或类型有误');
    return 'Uint8Array · ' + bytes.length + ' 字节\n前八字节：' + bytes.slice(0, 8).join(',');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置测试数据，只在本页临时计算。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「生成 32 字节」。'}</Text>
          <Text style={styles.text}>{'2. 查看十进制预览和实际长度。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取同步随机字节'}>
        <ActionButton
          label={'生成 32 字节'}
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
