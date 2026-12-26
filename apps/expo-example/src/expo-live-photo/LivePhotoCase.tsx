import { LivePhotoView } from 'expo-live-photo';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel } from '../ui';
import type { LivePhotoCaseSpec } from './config';

export type { LivePhotoCaseSpec };

export function LivePhotoSpecPanel({ spec }: { spec: LivePhotoCaseSpec }) {
  return (
    <Panel eyebrow="用例说明">
      <View style={livePhotoSpecStyles.specBlock}>
        <Text style={livePhotoSpecStyles.specHeading}>前置条件</Text>
        <Text style={livePhotoSpecStyles.specText}>
          {spec.precondition ?? '已安装包含 expo-live-photo 原生模块的示例应用（iOS / HarmonyOS；Android 不支持实况照片）。'}
        </Text>
      </View>
      <View style={livePhotoSpecStyles.specBlock}>
        <Text style={livePhotoSpecStyles.specHeading}>测试步骤</Text>
        <Text style={livePhotoSpecStyles.specText}>
          {spec.steps ?? `点击「${spec.action}」，查看 Result。`}
        </Text>
      </View>
      <View style={livePhotoSpecStyles.specBlock}>
        <Text style={livePhotoSpecStyles.specHeading}>预期结果</Text>
        <Text style={livePhotoSpecStyles.specText}>{spec.expected}</Text>
      </View>
    </Panel>
  );
}

export function LivePhotoCase({
  spec,
  execute,
  manual = false,
  extraContent,
}: {
  spec: LivePhotoCaseSpec;
  execute: () => Promise<string> | string;
  manual?: boolean;
  extraContent?: ReactNode;
}) {
  const { state, run } = useCaseResult();

  return (
    <>
      <LivePhotoSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        {extraContent}
        <ActionButton
          label={spec.action}
          disabled={state.phase === 'running'}
          onPress={() => void run(() => {
            if (Platform.OS === 'android' || !LivePhotoView.isAvailable()) {
              throw new CaseConditionError(
                `expo-live-photo 仅支持 iOS 与 HarmonyOS 平台（当前平台：${Platform.OS}，LivePhotoView.isAvailable()=${String(LivePhotoView.isAvailable())}）。`
              );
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

export const livePhotoSpecStyles = StyleSheet.create({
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
