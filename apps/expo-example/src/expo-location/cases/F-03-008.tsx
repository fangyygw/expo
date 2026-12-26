import type { PermissionResponse } from 'expo';
import { useEffect, useRef } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { permissionSummary } from '../locationChecks';

const expected = 'getPermission() 与 requestPermission() 返回值符合权限契约，且 Hook 响应式状态同步一致。';

function samePermission(a: PermissionResponse | null, b: PermissionResponse) {
  return (
    a !== null &&
    a.status === b.status &&
    a.granted === b.granted &&
    a.canAskAgain === b.canAskAgain
  );
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [permission, requestPermission, getPermission] = API.useMotionActivityPermissions({
    get: false,
  });
  const permissionRef = useRef(permission);
  permissionRef.current = permission;
  const waiterRef = useRef<{
    expected: PermissionResponse;
    done: () => void;
  } | null>(null);

  useEffect(() => {
    const waiter = waiterRef.current;
    if (waiter && samePermission(permission, waiter.expected)) {
      waiterRef.current = null;
      waiter.done();
    }
  }, [permission]);

  async function verify(
    label: string,
    invoke: () => Promise<PermissionResponse>
  ) {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 没有运动识别权限。');
    const response = await invoke();
    const summary = permissionSummary(response);
    if (!samePermission(permissionRef.current, response)) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => {
          waiterRef.current = null;
          resolve();
        }, 500);
        waiterRef.current = {
          expected: response,
          done: () => {
            clearTimeout(timer);
            resolve();
          },
        };
      });
    }
    const synced = permissionRef.current;
    assertResult(
      samePermission(synced, response),
      `Hook 状态未同步：hook=${JSON.stringify(synced)}，response=${summary}`
    );
    return `${label} 返回与 Hook 状态一致：\n${summary}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'运动识别只在支持该硬件的移动设备上测试（iOS / Android / HarmonyOS 通用）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「刷新运动识别 Hook」调用 getPermission()，查看 Hook 当前状态是否更新。'}</Text>
        <Text>{'2. 点击「申请运动识别（Hook）」调用 requestPermission()，根据系统弹窗允许或拒绝。'}</Text>
        <Text>{'3. 在「执行结果」核对返回值与 Hook 响应式状态是否一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="刷新运动识别 Hook">
        <DataRow
          label="Hook 当前状态"
          value={permission ? JSON.stringify(permission) : 'null（尚未读取）'}
        />
        <ActionRow>
          <ActionButton
            label="刷新运动识别 Hook"
            disabled={state.phase === 'running'}
            onPress={() => void run(() => verify('getPermission()', getPermission))}
          />
          <ActionButton
            label="申请运动识别（Hook）"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(() => verify('requestPermission()', requestPermission))}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
