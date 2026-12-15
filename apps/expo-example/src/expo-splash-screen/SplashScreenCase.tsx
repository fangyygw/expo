import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { SplashScreenCaseSpec } from './config';

export type { SplashScreenCaseSpec };

export function SplashScreenCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: SplashScreenCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            {spec.precondition ?? '已安装包含 expo-splash-screen 原生模块的 HarmonyOS 示例应用。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => {
            if (String(Platform.OS) !== 'harmony') {
              throw new CaseConditionError('此用例用于验证 HarmonyOS 启动画面实现。');
            }
            return execute();
          })}
        />
        {extraContent}
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual={manual}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

export const splashSpecStyles = StyleSheet.create({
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

const styles = splashSpecStyles;
