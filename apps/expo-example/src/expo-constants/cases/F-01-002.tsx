import { StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回非空 User-Agent 或 null，并显示实际状态。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const ua = await Constants.getWebViewUserAgentAsync();
    assertResult(
      ua === null || (typeof ua === 'string' && ua.trim().length > 0),
      'User-Agent 返回格式异常'
    );
    return ua === null ? '接口返回 null' : '接口返回 User-Agent，共 ' + ua.length + ' 个字符';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用实际设备，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询 WebView UA」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对 Result 中是否返回字符串及字符数；允许接口返回 null。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取 WebView UA'}>
        <ActionButton
          label={'查询 WebView UA'}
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
