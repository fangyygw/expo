import * as DevClient from 'expo-dev-client';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'registerDevMenuItems 可正常注册测试项并在结束时恢复为空数组。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    try {
      await DevClient.registerDevMenuItems([
        { name: 'Expo DevClient 测试项', callback: () => {} },
      ]);
      return '已注册「Expo DevClient 测试项」并成功恢复为空列表。';
    } finally {
      await DevClient.registerDevMenuItems([]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS / Android / HarmonyOS 三端通用；结束后自动清理测试菜单项。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证菜单项注册与重置」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 确认注册与重置均无报错。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="自定义开发菜单项注册与重置">
        <ActionButton
          label="验证菜单项注册与重置"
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
