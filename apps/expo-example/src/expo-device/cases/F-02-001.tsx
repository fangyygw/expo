import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "API 等级为空或为正整数；鸿蒙 API 等级为正且系统名称为 HarmonyOS。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const { osName, osVersion, modelName, platformApiLevel, supportedCpuArchitectures, isDevice } = Device;
    assertResult(typeof isDevice === 'boolean', 'isDevice 不是布尔值。');
    assertResult(platformApiLevel === null || (Number.isInteger(platformApiLevel) && platformApiLevel > 0), '系统 API 等级无效。');
    if (String(Platform.OS) === 'harmony') {
      assertResult(osName === 'HarmonyOS' && platformApiLevel !== null, '鸿蒙系统字段错误。');
    }
    return JSON.stringify({ osName, osVersion, modelName, platformApiLevel, supportedCpuArchitectures, isDevice });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用当前测试设备；鸿蒙应报告 HarmonyOS。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对系统和设备字段」。"}</Text>
        <Text>{"2. 在「执行结果」查看系统名称、系统版本、设备型号、CPU 架构和 API 等级。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对系统和设备字段"}>
        <ActionButton
          label={"核对系统和设备字段"}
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
