import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'status 为合法枚举，granted 与 status 一致，canAskAgain 为布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const value = await API.requestPermissionsAsync();
    assertResult(
      ['granted', 'denied', 'undetermined'].includes(value.status) &&
        value.granted === (value.status === 'granted') &&
        typeof value.canAskAgain === 'boolean',
      '权限字段不符合约定：' + JSON.stringify(value)
    );
    return `status=${value.status}，granted=${value.granted}，canAskAgain=${value.canAskAgain}，expires=${value.expires}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'支持 iOS / Android / HarmonyOS。Android 可能弹出授权提示；iOS / HarmonyOS 无需动态弹窗，直接返回 granted。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「请求电话状态权限」（Android 上处理可能出现的授权弹窗）。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的权限字段是否一致。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求电话状态权限">
        <ActionButton
          label="请求电话状态权限"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
