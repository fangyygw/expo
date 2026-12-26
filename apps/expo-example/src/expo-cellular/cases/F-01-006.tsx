import { Platform, StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 返回布尔值；iOS / HarmonyOS / Web 校验安全返回 null 并显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      const value = await API.allowsVoipAsync();
      assertResult(value === null, `非 Android 平台预期返回 null，实际返回 ${String(value)}。`);
      throw new CaseConditionError(
        `该 API（allowsVoipAsync）为 Android 平台特有且已弃用（依赖 Android SipManager），当前平台（${Platform.OS}）不适用；直接调用已验证安全返回 null。`
      );
    }
    const value = await API.allowsVoipAsync();
    assertResult(value === null || typeof value === 'boolean', 'VoIP 返回值类型无效。');
    return `allowsVoipAsync() → ${String(value)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'仅支持 SIP API 的 Android 设备（@platform android，已弃用）；iOS / HarmonyOS / Web 无对应接口。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询兼容 VoIP 能力」。'}</Text>
          <Text style={styles.text}>{'2. 观察 Result 结论：Android 显示布尔值；非 Android 平台校验返回 null 并显示「条件不满足」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询兼容 VoIP 能力">
        <ActionButton
          label="查询兼容 VoIP 能力"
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
