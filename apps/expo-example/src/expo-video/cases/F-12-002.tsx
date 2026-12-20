import { VideoAirPlayButton } from 'expo-video';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  'iOS 设备渲染原生 AirPlay 路由按钮；HarmonyOS / Android 等非 iOS 平台返回「条件不满足」。';

export default function VideoAirPlayButtonCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `VideoAirPlayButton 为 iOS 平台特有 API（依赖 Apple AVRoutePickerView / AirPlay），当前平台（${Platform.OS}）不适用。`
      );
    }
    return 'iOS 平台已挂载 VideoAirPlayButton，请点击按钮核对系统 AirPlay 路由选择器。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>仅适用于 iOS 平台（@platform ios）。HarmonyOS 不提供 AirPlay 能力。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「检查 AirPlay 按钮」。</Text>
          <Text style={styles.specText}>2. 在 Result 中核对平台适用性判定。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="VideoAirPlayButton（iOS 专用）">
        {Platform.OS === 'ios' && (
          <View style={styles.preview}>
            <VideoAirPlayButton style={styles.button} />
          </View>
        )}
        <ActionButton
          disabled={state.phase === 'running'}
          label="检查 AirPlay 按钮"
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual={Platform.OS === 'ios'}
          ready={Platform.OS === 'ios' && state.phase === 'success'}
        />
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
  preview: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  button: {
    width: 44,
    height: 44,
  },
});
