import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '所有公开系统与设备常量类型均符合定义（不含 undefined）；鸿蒙 osName 为 HarmonyOS、platformApiLevel 为正整数、基础硬件与系统字段非空。';

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const {
      isDevice,
      brand,
      manufacturer,
      modelId,
      modelName,
      designName,
      productName,
      deviceName,
      deviceYearClass,
      supportedCpuArchitectures,
      osName,
      osVersion,
      osBuildId,
      osInternalBuildId,
      osBuildFingerprint,
      platformApiLevel,
    } = Device;

    assertResult(typeof isDevice === 'boolean', `isDevice 不是布尔值：${String(isDevice)}`);
    assertResult(isNullableString(brand), `brand 类型无效：${typeof brand}`);
    assertResult(isNullableString(manufacturer), `manufacturer 类型无效：${typeof manufacturer}`);
    assertResult(isNullableString(modelId), `modelId 类型无效：${typeof modelId}`);
    assertResult(isNullableString(modelName), `modelName 类型无效：${typeof modelName}`);
    assertResult(isNullableString(designName), `designName 类型无效：${typeof designName}`);
    assertResult(isNullableString(productName), `productName 类型无效：${typeof productName}`);
    assertResult(isNullableString(deviceName), `deviceName 类型无效：${typeof deviceName}`);
    assertResult(
      deviceYearClass === null || (Number.isInteger(deviceYearClass) && deviceYearClass > 0),
      `deviceYearClass 类型无效（不应为 undefined）：${String(deviceYearClass)}`
    );
    assertResult(
      supportedCpuArchitectures === null ||
        (Array.isArray(supportedCpuArchitectures) &&
          supportedCpuArchitectures.length > 0 &&
          supportedCpuArchitectures.every((abi) => typeof abi === 'string' && abi.trim().length > 0)),
      `supportedCpuArchitectures 无效：${JSON.stringify(supportedCpuArchitectures)}`
    );
    assertResult(isNullableString(osName), `osName 类型无效：${typeof osName}`);
    assertResult(isNullableString(osVersion), `osVersion 类型无效：${typeof osVersion}`);
    assertResult(isNullableString(osBuildId), `osBuildId 类型无效：${typeof osBuildId}`);
    assertResult(isNullableString(osInternalBuildId), `osInternalBuildId 类型无效：${typeof osInternalBuildId}`);
    assertResult(isNullableString(osBuildFingerprint), `osBuildFingerprint 类型无效：${typeof osBuildFingerprint}`);
    assertResult(
      platformApiLevel === null || (Number.isInteger(platformApiLevel) && platformApiLevel > 0),
      `系统 API 等级无效：${String(platformApiLevel)}`
    );

    if (String(Platform.OS) === 'harmony') {
      assertResult(osName === 'HarmonyOS', `鸿蒙 osName 应为 HarmonyOS，实际=${String(osName)}`);
      assertResult(platformApiLevel !== null && platformApiLevel > 0, `鸿蒙 API 等级无效：${String(platformApiLevel)}`);
      assertResult(typeof osVersion === 'string' && osVersion.trim().length > 0, '鸿蒙 osVersion 为空。');
      assertResult(typeof osBuildId === 'string' && osBuildId.trim().length > 0, '鸿蒙 osBuildId 为空。');
      assertResult(typeof osInternalBuildId === 'string' && osInternalBuildId.trim().length > 0, '鸿蒙 osInternalBuildId 为空。');
      assertResult(typeof osBuildFingerprint === 'string' && osBuildFingerprint.trim().length > 0, '鸿蒙 osBuildFingerprint 为空。');
      assertResult(typeof brand === 'string' && brand.trim().length > 0, '鸿蒙 brand 为空。');
      assertResult(typeof manufacturer === 'string' && manufacturer.trim().length > 0, '鸿蒙 manufacturer 为空。');
      assertResult(typeof modelName === 'string' && modelName.trim().length > 0, '鸿蒙 modelName 为空。');
      assertResult(typeof deviceName === 'string' && deviceName.trim().length > 0, '鸿蒙 deviceName 为空。');
      assertResult(modelId === null, `鸿蒙不支持 iOS modelId，应返回 null，实际=${String(modelId)}`);
      assertResult(deviceYearClass === null, `鸿蒙 deviceYearClass 应为 null，实际=${String(deviceYearClass)}`);
    }

    return [
      `isDevice: ${String(isDevice)}`,
      `brand / manufacturer: ${String(brand)} / ${String(manufacturer)}`,
      `modelName / deviceName: ${String(modelName)} / ${String(deviceName)}`,
      `designName / productName: ${String(designName)} / ${String(productName)}`,
      `modelId (iOS 专属): ${String(modelId)}`,
      `deviceYearClass: ${String(deviceYearClass)}`,
      `osName / osVersion: ${String(osName)} / ${String(osVersion)}`,
      `osBuildId / osInternalBuildId: ${String(osBuildId)} / ${String(osInternalBuildId)}`,
      `osBuildFingerprint: ${String(osBuildFingerprint)}`,
      `platformApiLevel: ${String(platformApiLevel)}`,
      `supportedCpuArchitectures: ${JSON.stringify(supportedCpuArchitectures)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用当前测试设备；鸿蒙应报告 HarmonyOS 与真实硬件/系统常量，不适用字段应为 null（而非 undefined）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对系统和设备字段」。'}</Text>
        <Text>{'2. 在「执行结果」逐项查看 16 个公开常量的实测值与类型校验结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对系统和设备字段'}>
        <ActionButton
          label={'核对系统和设备字段'}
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
