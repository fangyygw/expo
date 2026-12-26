import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  '全部 18 个公开设备与系统常量类型均符合定义（不含 undefined），且按 iOS、Android、HarmonyOS、Web 各自平台约定校验关键字段有效。';

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      const os = String(Platform.OS);
      const {
        isDevice,
        brand,
        manufacturer,
        modelId,
        modelName,
        designName,
        productName,
        deviceType,
        deviceYearClass,
        totalMemory,
        supportedCpuArchitectures,
        osName,
        osVersion,
        osBuildId,
        osInternalBuildId,
        osBuildFingerprint,
        platformApiLevel,
        deviceName,
      } = Device;

      entries.push(`1. 当前平台：${os}，校验全部 18 个公开常量的基础类型（无 undefined）`);
      assertResult(typeof isDevice === 'boolean', `isDevice 不是布尔值：${String(isDevice)}`);
      assertResult(isNullableString(brand), `brand 类型无效：${typeof brand}`);
      assertResult(isNullableString(manufacturer), `manufacturer 类型无效：${typeof manufacturer}`);
      assertResult(isNullableString(modelId), `modelId 类型无效：${typeof modelId}`);
      assertResult(isNullableString(modelName), `modelName 类型无效：${typeof modelName}`);
      assertResult(isNullableString(designName), `designName 类型无效：${typeof designName}`);
      assertResult(isNullableString(productName), `productName 类型无效：${typeof productName}`);
      assertResult(
        deviceType === null ||
          (typeof deviceType === 'number' && Device.DeviceType[deviceType] !== undefined),
        `deviceType 类型或枚举值无效：${String(deviceType)}`
      );
      assertResult(
        deviceYearClass === null || (Number.isInteger(deviceYearClass) && deviceYearClass > 0),
        `deviceYearClass 类型无效（不应为 undefined）：${String(deviceYearClass)}`
      );
      assertResult(
        totalMemory === null || (Number.isSafeInteger(totalMemory) && totalMemory > 0),
        `totalMemory 类型无效（不应为 undefined）：${String(totalMemory)}`
      );
      assertResult(
        supportedCpuArchitectures === null ||
          (Array.isArray(supportedCpuArchitectures) &&
            supportedCpuArchitectures.length > 0 &&
            supportedCpuArchitectures.every((abi) => isNonEmptyString(abi))),
        `supportedCpuArchitectures 无效：${JSON.stringify(supportedCpuArchitectures)}`
      );
      assertResult(isNullableString(osName), `osName 类型无效：${typeof osName}`);
      assertResult(isNullableString(osVersion), `osVersion 类型无效：${typeof osVersion}`);
      assertResult(isNullableString(osBuildId), `osBuildId 类型无效：${typeof osBuildId}`);
      assertResult(
        isNullableString(osInternalBuildId),
        `osInternalBuildId 类型无效：${typeof osInternalBuildId}`
      );
      assertResult(
        isNullableString(osBuildFingerprint),
        `osBuildFingerprint 类型无效：${typeof osBuildFingerprint}`
      );
      assertResult(
        platformApiLevel === null || (Number.isInteger(platformApiLevel) && platformApiLevel > 0),
        `platformApiLevel 类型无效：${String(platformApiLevel)}`
      );
      assertResult(isNullableString(deviceName), `deviceName 类型无效：${typeof deviceName}`);
      entries.push('✓ 全部 18 个常量基础类型校验通过');

      const deviceTypeLabel =
        deviceType !== null ? `${Device.DeviceType[deviceType]} (${deviceType})` : 'null';
      entries.push(`2. 实测字段值：`);
      entries.push(`   isDevice=${String(isDevice)}, deviceType=${deviceTypeLabel}`);
      entries.push(`   brand=${String(brand)}, manufacturer=${String(manufacturer)}`);
      entries.push(`   modelId=${String(modelId)}, modelName=${String(modelName)}`);
      entries.push(`   designName=${String(designName)}, productName=${String(productName)}`);
      entries.push(`   deviceYearClass=${String(deviceYearClass)}, totalMemory=${String(totalMemory)}`);
      entries.push(`   supportedCpuArchitectures=${JSON.stringify(supportedCpuArchitectures)}`);
      entries.push(`   osName=${String(osName)}, osVersion=${String(osVersion)}`);
      entries.push(`   osBuildId=${String(osBuildId)}, osInternalBuildId=${String(osInternalBuildId)}`);
      entries.push(`   osBuildFingerprint=${String(osBuildFingerprint)}`);
      entries.push(`   platformApiLevel=${String(platformApiLevel)}, deviceName=${String(deviceName)}`);

      switch (os) {
        case 'ios':
          assertResult(brand === 'Apple', `iOS brand 预期 Apple，实际=${String(brand)}`);
          assertResult(
            manufacturer === 'Apple',
            `iOS manufacturer 预期 Apple，实际=${String(manufacturer)}`
          );
          assertResult(isNonEmptyString(modelId), `iOS modelId 应为非空字符串，实际=${String(modelId)}`);
          assertResult(totalMemory !== null && totalMemory > 0, `iOS totalMemory 无效：${String(totalMemory)}`);
          assertResult(deviceType !== null, 'iOS deviceType 不应为 null。');
          assertResult(isNonEmptyString(osName), `iOS osName 为空：${String(osName)}`);
          assertResult(isNonEmptyString(osVersion), `iOS osVersion 为空：${String(osVersion)}`);
          assertResult(
            osBuildId === osInternalBuildId,
            `iOS osBuildId 与 osInternalBuildId 应一致：${String(osBuildId)} vs ${String(osInternalBuildId)}`
          );
          assertResult(isNonEmptyString(deviceName), `iOS deviceName 为空：${String(deviceName)}`);
          assertResult(designName === null, `iOS designName 应为 null，实际=${String(designName)}`);
          assertResult(productName === null, `iOS productName 应为 null，实际=${String(productName)}`);
          assertResult(
            osBuildFingerprint === null,
            `iOS osBuildFingerprint 应为 null，实际=${String(osBuildFingerprint)}`
          );
          assertResult(
            platformApiLevel === null,
            `iOS platformApiLevel 应为 null，实际=${String(platformApiLevel)}`
          );
          entries.push('✓ iOS 平台字段断言全部通过');
          break;
        case 'android':
          assertResult(modelId === null, `Android modelId 应为 null，实际=${String(modelId)}`);
          assertResult(
            platformApiLevel !== null && platformApiLevel > 0,
            `Android platformApiLevel 无效：${String(platformApiLevel)}`
          );
          assertResult(totalMemory !== null && totalMemory > 0, `Android totalMemory 无效：${String(totalMemory)}`);
          assertResult(deviceType !== null, 'Android deviceType 不应为 null。');
          assertResult(isNonEmptyString(brand), 'Android brand 为空。');
          assertResult(isNonEmptyString(manufacturer), 'Android manufacturer 为空。');
          assertResult(isNonEmptyString(modelName), 'Android modelName 为空。');
          assertResult(isNonEmptyString(designName), 'Android designName 为空。');
          assertResult(isNonEmptyString(productName), 'Android productName 为空。');
          assertResult(isNonEmptyString(osVersion), 'Android osVersion 为空。');
          assertResult(isNonEmptyString(osBuildId), 'Android osBuildId 为空。');
          assertResult(isNonEmptyString(osInternalBuildId), 'Android osInternalBuildId 为空。');
          assertResult(isNonEmptyString(osBuildFingerprint), 'Android osBuildFingerprint 为空。');
          entries.push('✓ Android 平台字段断言全部通过');
          break;
        case 'harmony':
          assertResult(osName === 'HarmonyOS', `HarmonyOS osName 应为 HarmonyOS，实际=${String(osName)}`);
          assertResult(
            platformApiLevel !== null && platformApiLevel > 0,
            `HarmonyOS platformApiLevel 无效：${String(platformApiLevel)}`
          );
          assertResult(deviceType !== null, 'HarmonyOS deviceType 不应为 null。');
          assertResult(isNonEmptyString(osVersion), 'HarmonyOS osVersion 为空。');
          assertResult(isNonEmptyString(osBuildId), 'HarmonyOS osBuildId 为空。');
          assertResult(isNonEmptyString(osInternalBuildId), 'HarmonyOS osInternalBuildId 为空。');
          assertResult(isNonEmptyString(osBuildFingerprint), 'HarmonyOS osBuildFingerprint 为空。');
          assertResult(isNonEmptyString(brand), 'HarmonyOS brand 为空。');
          assertResult(isNonEmptyString(manufacturer), 'HarmonyOS manufacturer 为空。');
          assertResult(isNonEmptyString(modelName), 'HarmonyOS modelName 为空。');
          assertResult(isNonEmptyString(deviceName), 'HarmonyOS deviceName 为空。');
          assertResult(modelId === null, `HarmonyOS modelId 应为 null，实际=${String(modelId)}`);
          assertResult(
            deviceYearClass === null,
            `HarmonyOS deviceYearClass 应为 null，实际=${String(deviceYearClass)}`
          );
          entries.push('✓ HarmonyOS 平台字段断言全部通过');
          break;
        case 'web':
          assertResult(isDevice === true, `Web isDevice 应为 true，实际=${String(isDevice)}`);
          assertResult(brand === null, `Web brand 应为 null，实际=${String(brand)}`);
          assertResult(modelId === null, `Web modelId 应为 null，实际=${String(modelId)}`);
          assertResult(designName === null, `Web designName 应为 null，实际=${String(designName)}`);
          assertResult(productName === null, `Web productName 应为 null，实际=${String(productName)}`);
          assertResult(deviceYearClass === null, `Web deviceYearClass 应为 null，实际=${String(deviceYearClass)}`);
          assertResult(osBuildId === null, `Web osBuildId 应为 null，实际=${String(osBuildId)}`);
          assertResult(osInternalBuildId === null, `Web osInternalBuildId 应为 null，实际=${String(osInternalBuildId)}`);
          assertResult(
            osBuildFingerprint === null,
            `Web osBuildFingerprint 应为 null，实际=${String(osBuildFingerprint)}`
          );
          assertResult(platformApiLevel === null, `Web platformApiLevel 应为 null，实际=${String(platformApiLevel)}`);
          assertResult(deviceName === null, `Web deviceName 应为 null，实际=${String(deviceName)}`);
          entries.push('✓ Web 平台字段断言全部通过');
          break;
        default:
          entries.push(`ℹ 平台 ${os} 仅执行基础类型校验`);
          break;
      }
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS、Android、HarmonyOS 或 Web 上运行。各平台按自身公开语义校验 18 个常量，不支持字段应为 null（而非 undefined）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对系统和设备字段」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」逐项核对全部 18 个公开常量的实测值与分平台断言结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对系统和设备字段'}>
        <ActionButton
          label={'核对系统和设备字段'}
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
