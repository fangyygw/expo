import { StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'slug 为 expo-example，运行会话标识已生成。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const slug = Constants.expoConfig?.slug;
    assertResult(slug === 'expo-example' && Boolean(Constants.sessionId), '应用配置或会话标识异常');
    return '应用 slug：' + slug + '\n会话标识：已生成';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机上打开 expo-example。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取应用配置」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的应用 slug。'}</Text>
          <Text style={styles.text}>{'3. 核对会话标识显示为「已生成」。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取应用配置'}>
        <ActionButton
          label={'读取应用配置'}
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
