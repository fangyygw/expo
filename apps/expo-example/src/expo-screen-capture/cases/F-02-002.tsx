import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Panel } from '../../ui';
import { UnavailabilityError } from 'expo-modules-core';
import * as ScreenCapture from 'expo-screen-capture';

export async function verify() {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError(`当前平台为 ${Platform.OS}，请在 HarmonyOS 上执行。`);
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
          <Text style={styles.specText}>在 HarmonyOS 上运行。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>点击「检查平台边界」。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>两个应用切换器保护方法均以 UnavailabilityError 拒绝。</Text>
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
