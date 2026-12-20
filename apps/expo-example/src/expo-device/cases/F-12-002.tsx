import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '鸿蒙和 Android 对已知能力返回 true，对虚构能力、非本平台名称及空字符串均返回 false；iOS 和 Web 返回 false。';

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
    const otherPlatform = harmony ? 'android.hardware.touchscreen' : 'SystemCapability.ArkUI.ArkUI.Full';
    const [supported, unsupported, foreign, empty] = await Promise.all([
      Device.hasPlatformFeatureAsync(known),
      Device.hasPlatformFeatureAsync(unknown),
      Device.hasPlatformFeatureAsync(otherPlatform),
      Device.hasPlatformFeatureAsync(''),
    ]);
    assertResult(
      supported === (harmony || Platform.OS === 'android'),
      `已知能力返回值不符：${known} -> ${String(supported)}`
    );
    assertResult(unsupported === false, `虚构能力应返回 false：${unknown} -> ${String(unsupported)}`);
    assertResult(foreign === false, `非本平台能力名应返回 false：${otherPlatform} -> ${String(foreign)}`);
    assertResult(empty === false, `空字符串应返回 false，实际=${String(empty)}`);
    return [
      `${known}：${String(supported)}`,
      `${unknown}：${String(unsupported)}`,
      `${otherPlatform}：${String(foreign)}`,
      `空字符串 ""：${String(empty)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'鸿蒙使用 SystemCapability.* 查询（canIUse），Android 从系统功能列表读取已知名称。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对系统能力」。'}</Text>
        <Text>{'2. 在「执行结果」核对已知能力、虚构能力、跨平台名称及空字符串四组返回结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对系统能力'}>
        <ActionButton
          label={'核对系统能力'}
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
