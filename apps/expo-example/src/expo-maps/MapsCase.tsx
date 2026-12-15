import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { MapsCaseSpec } from './config';

export type { MapsCaseSpec };

export function MapsSpecPanel({ spec }: { spec: MapsCaseSpec }) {
  return (
    <Panel eyebrow="用例说明">
      <View style={mapsSpecStyles.specBlock}>
        <Text style={mapsSpecStyles.specHeading}>前置条件</Text>
        <Text style={mapsSpecStyles.specText}>
          {spec.precondition ?? '已安装包含 expo-maps 原生模块的 HarmonyOS 示例应用。'}
        </Text>
      </View>
      <View style={mapsSpecStyles.specBlock}>
        <Text style={mapsSpecStyles.specHeading}>测试步骤</Text>
        <Text style={mapsSpecStyles.specText}>
          {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
        </Text>
      </View>
      <View style={mapsSpecStyles.specBlock}>
        <Text style={mapsSpecStyles.specHeading}>预期结果</Text>
        <Text style={mapsSpecStyles.specText}>{spec.expected}</Text>
      </View>
    </Panel>
  );
}

export function MapsCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: MapsCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <MapsSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        {extraContent}
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => {
            if (String(Platform.OS) !== 'harmony') {
              throw new CaseConditionError('此用例用于验证 HarmonyOS 地图实现。');
            }
            return execute();
          })}
        />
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

export const mapsSpecStyles = StyleSheet.create({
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
