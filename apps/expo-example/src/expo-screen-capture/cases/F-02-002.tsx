import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import { UnavailabilityError } from 'expo-modules-core';
import * as ScreenCapture from 'expo-screen-capture';

export async function verify() {
  if (Platform.OS === 'ios') {
    throw new CaseConditionError('iOS 原生支持应用切换器保护，请执行 F-04-002 / F-04-003 验证。');
  }
  const methods = [ScreenCapture.enableAppSwitcherProtectionAsync, ScreenCapture.disableAppSwitcherProtectionAsync];
  const messages: string[] = [];
  for (const method of methods) {
    try {
      await method();
    } catch (error) {
      if (!(error instanceof UnavailabilityError)) throw error;
      messages.push(error.message);
      continue;
    }
    throw new Error('应用切换器保护接口未返回预期的 UnavailabilityError。');
  }
  return messages.join('\n');
}

export default function CapturePlatformCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>在 Android / HarmonyOS 上运行；iOS 支持应用切换器保护，将提示「条件不满足」并引导至 F-04-002 / F-04-003。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「检查平台边界」。\n2. 查看 Result，确认 iOS 特有的 enableAppSwitcherProtectionAsync 与 disableAppSwitcherProtectionAsync 均以 UnavailabilityError 拒绝。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>两个 iOS 专属应用切换器保护方法在 Android / HarmonyOS 上均抛出 UnavailabilityError，不崩溃且 Result 自动判定 PASS。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="平台专属接口">
        <ActionButton label={'检查平台边界'} disabled={state.phase === 'running'} onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="两个应用切换器保护方法均以 UnavailabilityError 拒绝。" state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
