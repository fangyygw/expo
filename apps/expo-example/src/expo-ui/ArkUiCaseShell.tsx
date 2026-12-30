import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Note, Panel, palette } from '../ui';
import { isArkUIAvailable } from './arkUiLoader';

interface ArkUiCaseShellProps {
  componentName: string;
  title: string;
  steps: string[];
  expected: string;
  verifyLabel?: string;
  manual?: boolean;
  onVerify: () => Promise<string> | string;
  children: ReactNode;
}

export function assertArkUIAvailable(componentName: string): void {
  if (!isArkUIAvailable) {
    throw new CaseConditionError(
      `@expo/ui/ark-ui（${componentName}）为 HarmonyOS ArkUI 平台专属声明式组件（@platform harmony），当前平台（${Platform.OS}）不适用。iOS 请使用 @expo/ui/swift-ui，Android 请使用 @expo/ui/jetpack-compose，三端通用请使用 @expo/ui。`
    );
  }
}

export function ArkUiCaseShell({
  componentName,
  title,
  steps,
  expected,
  verifyLabel = '记录并校验组件状态',
  manual = true,
  onVerify,
  children,
}: ArkUiCaseShellProps) {
  const { state, run } = useCaseResult();

  async function handleRun() {
    assertArkUIAvailable(componentName);
    return await onVerify();
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {
              'HarmonyOS 真机运行示例应用（验证 @expo/ui/ark-ui 原生 ArkUI 渲染）；iOS / Android 运行本用例将自动上报「条件不满足」。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          {steps.map((step, idx) => (
            <Text key={idx} style={styles.text}>
              {`${idx + 1}. ${step}`}
            </Text>
          ))}
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title={title}>
        {isArkUIAvailable ? (
          children
        ) : (
          <Note>
            {`当前平台为 ${Platform.OS}，@expo/ui/ark-ui 仅在 HarmonyOS 生效。点击下方按钮将按平台规范上报「条件不满足」。`}
          </Note>
        )}
        <ActionButton
          label={verifyLabel}
          disabled={state.phase === 'running'}
          onPress={() => void run(handleRun)}
        />
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual={manual && isArkUIAvailable}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.chipRow}>{children}</View>;
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
