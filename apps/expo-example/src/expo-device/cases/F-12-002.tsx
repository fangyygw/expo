import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "鸿蒙和 Android 应对已知能力返回 true，对虚构能力返回 false，iOS 和 Web 返回 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const harmony = String(Platform.OS) === 'harmony';
    const known = harmony
      ? 'SystemCapability.ArkUI.ArkUI.Full'
      : Platform.OS === 'android'
        ? (await Device.getPlatformFeaturesAsync())[0]
        : 'android.hardware.touchscreen';
    assertResult(known, '系统功能清单为空。');
    const unknown = harmony ? 'SystemCapability.ExpoDemo.DoesNotExist' : 'expo.demo.does.not.exist';
    const [supported, unsupported] = await Promise.all([
      Device.hasPlatformFeatureAsync(known),
      Device.hasPlatformFeatureAsync(unknown),
    ]);
    assertResult(supported === (harmony || Platform.OS === 'android') && unsupported === false, '已知或虚构能力的返回值不符。');
    return known + '：' + supported + '\n' + unknown + '：' + unsupported;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙检查已知的 ArkUI 能力，Android 从系统功能列表读取已知名称。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对系统能力」。"}</Text>
        <Text>{"2. 在「执行结果」对照已知能力与虚构能力各自的布尔结果。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对系统能力"}>
        <ActionButton
          label={"核对系统能力"}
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
