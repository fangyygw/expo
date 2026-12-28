import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 与 HarmonyOS 对已知能力返回 true，对虚构能力、跨平台能力名及空字符串均返回 false；iOS 与 Web 四组查询均返回 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，构造四组能力探测入参`);
      let known: string | undefined;
      let unknown: string;
      let otherPlatform: string;
      let expectKnown: boolean;

      if (Platform.OS === 'android') {
        const features = await Device.getPlatformFeaturesAsync();
        known = features.find((n): n is string => typeof n === 'string' && n.trim().length > 0);
        unknown = 'expo.demo.does.not.exist';
        otherPlatform = 'SystemCapability.ArkUI.ArkUI.Full';
        expectKnown = true;
      } else if (Platform.OS === 'ios' || Platform.OS === 'web') {
        known = 'android.hardware.touchscreen';
        unknown = 'expo.demo.does.not.exist';
        otherPlatform = 'SystemCapability.ArkUI.ArkUI.Full';
        expectKnown = false;
      } else {
        known = 'SystemCapability.ArkUI.ArkUI.Full';
        unknown = 'SystemCapability.ExpoDemo.DoesNotExist';
        otherPlatform = 'android.hardware.touchscreen';
        expectKnown = true;
      }

      assertResult(typeof known === 'string' && known.length > 0, '系统功能清单中未找到可用的已知能力名称。');
      entries.push(`2. 入参：known=${known}, unknown=${unknown}, foreign=${otherPlatform}, empty=""`);

      const [supported, unsupported, foreign, empty] = await Promise.all([
        Device.hasPlatformFeatureAsync(known),
        Device.hasPlatformFeatureAsync(unknown),
        Device.hasPlatformFeatureAsync(otherPlatform),
        Device.hasPlatformFeatureAsync(''),
      ]);
      entries.push(`3. 返回值：known=${String(supported)}, unknown=${String(unsupported)}, foreign=${String(foreign)}, empty=${String(empty)}`);

      assertResult(
        supported === expectKnown,
        `已知能力返回值不符：${known} -> ${String(supported)}（预期 ${String(expectKnown)}）`
      );
      entries.push(`✓ ${known} === ${String(expectKnown)}`);

      assertResult(unsupported === false, `虚构能力应返回 false：${unknown} -> ${String(unsupported)}`);
      entries.push(`✓ ${unknown} === false`);

      assertResult(
        foreign === false,
        `跨平台能力名应返回 false：${otherPlatform} -> ${String(foreign)}`
      );
      entries.push(`✓ ${otherPlatform} === false`);

      assertResult(empty === false, `空字符串应返回 false，实际=${String(empty)}`);
      entries.push('✓ 空字符串 "" === false');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 从系统功能清单选取首个非空能力名，HarmonyOS 使用 SystemCapability.ArkUI.ArkUI.Full（canIUse）；iOS 与 Web 预期全部返回 false。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对系统能力」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」核对已知能力、虚构能力、跨平台能力名及空字符串四组返回结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对系统能力'}>
        <ActionButton
          label={'核对系统能力'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} manual={false} state={state} />
      </Panel>
    </>
  );
}
