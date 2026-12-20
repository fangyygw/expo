import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 返回非空系统功能清单；HarmonyOS 为 Android 特有 API（不支持枚举全量能力，降级返回空数组 []），直接显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) === 'harmony') {
      const names = await Device.getPlatformFeaturesAsync();
      assertResult(
        Array.isArray(names) && names.length === 0,
        `HarmonyOS 降级调用 getPlatformFeaturesAsync 预期返回空数组 []，实际=${JSON.stringify(names)}`
      );
      throw new CaseConditionError(
        '该 API（getPlatformFeaturesAsync）为 Android 平台特有，HarmonyOS 不适用：鸿蒙系统仅提供单项 SystemCapability 查询（请使用 hasPlatformFeatureAsync），不支持枚举全量清单（已验证调用安全返回 []，不会崩溃）。'
      );
    }
    const names = await Device.getPlatformFeaturesAsync();
    assertResult(Array.isArray(names) && names.every((name) => typeof name === 'string' && name.trim()), '清单中有无效名称。');
    assertResult(Platform.OS === 'android' ? names.length > 0 : names.length === 0, '平台返回的功能条数不符。');
    return '功能总数：' + names.length + '\n示例：' + names.slice(0, 3).join(', ');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 提供全量系统功能清单；HarmonyOS 不支持枚举全量 SystemCapability，属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「列出系统功能」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且安全返回 [] 无崩溃；Android 显示功能总数与示例。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'列出系统功能'}>
        <ActionButton
          label={'列出系统功能'}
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
