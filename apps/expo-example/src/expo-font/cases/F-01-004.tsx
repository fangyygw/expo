import * as Font from 'expo-font';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseResult, type CaseResultState } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { fontCases } from '../config';
import { assertFontState, fontSource } from '../fixtures';

const spec = fontCases['F-01-004'];
let nextAttempt = 0;

function HookResult({ family }: { family: string }) {
  const [loaded, error] = Font.useFonts({ [family]: fontSource });

  useEffect(() => {
    return () => {
      void Font.unloadAsync(family).catch(() => {});
    };
  }, [family]);

  let state: CaseResultState = { phase: 'running' };
  if (error) {
    state = { phase: 'error', output: error.message };
  } else if (loaded) {
    try {
      assertFontState(family, true);
      state = { phase: 'success', output: `${family}: loaded=true，error=null，查询一致。` };
    } catch (failure) {
      state = { phase: 'error', output: String(failure) };
    }
  }
  return <CaseResult state={state} expected={spec.expected} />;
}

export default function FontHookCase() {
  const [family, setFamily] = useState<string>();
  const harmony = String(Platform.OS) === 'harmony';

  const fallbackState: CaseResultState | undefined = family
    ? {
        phase: 'error',
        conditionUnmet: true,
        output: '此用例用于验证 HarmonyOS 字体实现。',
      }
    : undefined;

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>已安装包含 Expo Font 原生模块的 HarmonyOS 示例应用。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>{spec.steps}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label={spec.action}
          onPress={() => setFamily(`ExpoExampleHook${++nextAttempt}`)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        {family && harmony
          ? <HookResult key={family} family={family} />
          : <CaseResult expected={spec.expected} state={fallbackState} />}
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
