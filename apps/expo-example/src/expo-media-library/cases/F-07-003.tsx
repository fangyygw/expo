import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Legacy from 'expo-media-library/legacy';
import { permissionSummary } from '../mediaFixtures';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Legacy.MediaType / SortBy / PermissionStatus 常量齐全，isAvailableAsync、getPermissionsAsync、requestPermissionsAsync 及 usePermissions 三元组返回有效值。';

export default function TestCase() {
  const [steps, setSteps] = useState<string[]>([]);
  const { state, run } = useCaseResult();
  const [permissionResponse, requestPermission, getPermission] = Legacy.usePermissions({
    writeOnly: false,
    granularPermissions: ['photo'],
  });

  async function verify() {
    const logs: string[] = [];
    assertResult(
      Legacy.MediaType.photo === 'photo' &&
        Legacy.MediaType.video === 'video' &&
        Legacy.MediaType.audio === 'audio' &&
        Legacy.MediaType.unknown === 'unknown',
      `Legacy.MediaType 异常：${JSON.stringify(Legacy.MediaType)}`
    );
    logs.push(`Legacy.MediaType：${JSON.stringify(Legacy.MediaType)}`);

    const sortKeys = [
      'default',
      'creationTime',
      'modificationTime',
      'mediaType',
      'width',
      'height',
      'duration',
    ] as const;
    for (const key of sortKeys) {
      assertResult(Legacy.SortBy[key] === key, `Legacy.SortBy.${key} 异常：${String(Legacy.SortBy[key])}`);
    }
    logs.push(`Legacy.SortBy：${sortKeys.length} 项键核对通过`);

    assertResult(
      Legacy.PermissionStatus.GRANTED === 'granted' &&
        Legacy.PermissionStatus.DENIED === 'denied' &&
        Legacy.PermissionStatus.UNDETERMINED === 'undetermined',
      `Legacy.PermissionStatus 异常：${JSON.stringify(Legacy.PermissionStatus)}`
    );
    logs.push('Legacy.PermissionStatus：granted / denied / undetermined 核对通过');

    const available = await Legacy.isAvailableAsync();
    assertResult(typeof available === 'boolean', `isAvailableAsync 应返回布尔值，实际 ${String(available)}`);
    const wantAvailable = Platform.OS !== 'web';
    assertResult(
      available === wantAvailable,
      `Legacy.isAvailableAsync 期望 ${String(wantAvailable)}，实际 ${String(available)}`
    );
    logs.push(`Legacy.isAvailableAsync()：${String(available)}`);

    const current = await Legacy.getPermissionsAsync(false, ['photo']);
    logs.push('Legacy.getPermissionsAsync()：' + permissionSummary(current));

    const requested = await Legacy.requestPermissionsAsync(false, ['photo']);
    logs.push('Legacy.requestPermissionsAsync()：' + permissionSummary(requested));

    assertResult(typeof requestPermission === 'function', 'Legacy.usePermissions[1] 应为函数');
    assertResult(typeof getPermission === 'function', 'Legacy.usePermissions[2] 应为函数');
    if (permissionResponse !== null) {
      logs.push('Legacy.usePermissions[0]：' + permissionSummary(permissionResponse));
    } else {
      logs.push('Legacy.usePermissions[0]：null');
    }
    const hookFetched = await getPermission();
    logs.push('Legacy.usePermissions[2]()：' + permissionSummary(hookFetched));
    const hookRequested = await requestPermission();
    logs.push('Legacy.usePermissions[1]()：' + permissionSummary(hookRequested));

    setSteps(logs);
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'适用于 iOS / Android / HarmonyOS，使用 expo-media-library/legacy 子路径。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「校验 Legacy 常量与权限」。'}</Text>
        <Text>{'2. 若弹出系统权限窗，请允许或拒绝；在「执行结果」核对常量、可用性、权限函数及 usePermissions 三元组返回值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'Legacy 常量、可用性与权限'}>
        <ActionButton
          label={'校验 Legacy 常量与权限'}
          disabled={state.phase === 'running'}
          onPress={() => {
            setSteps([]);
            void run(verify);
          }}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        {steps.map((step, index) => (
          <DataRow key={index} label={String(index + 1)} value={step} />
        ))}
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
