import { useEffect, useRef } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { permissionSummary } from '../locationChecks';

const expected = 'getPermission() 与 requestPermission() 返回值符合权限契约，且 Hook 响应式状态同步一致。';

function samePermission(
  a: API.LocationPermissionResponse | null,
  b: API.LocationPermissionResponse
) {
  return (
    a !== null &&
    a.status === b.status &&
    a.granted === b.granted &&
    a.canAskAgain === b.canAskAgain
  );
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [permission, requestPermission, getPermission] = API.useForegroundPermissions({
    get: false,
  });
  const permissionRef = useRef(permission);
  permissionRef.current = permission;
  const waiterRef = useRef<{
    expected: API.LocationPermissionResponse;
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
    invoke: () => Promise<API.LocationPermissionResponse>
  ) {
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
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「刷新前台定位 Hook」调用 getPermission()，查看下方 Hook 当前状态是否更新。'}</Text>
        <Text>{'2. 点击「申请前台定位（Hook）」调用 requestPermission()，根据弹窗授权或拒绝。'}</Text>
        <Text>{'3. 在「执行结果」核对返回值与 Hook 响应式状态是否一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="刷新前台定位 Hook">
        <DataRow
          label="Hook 当前状态"
          value={permission ? JSON.stringify(permission) : 'null（尚未读取）'}
        />
        <ActionRow>
          <ActionButton
            label="刷新前台定位 Hook"
            disabled={state.phase === 'running'}
            onPress={() => void run(() => verify('getPermission()', getPermission))}
          />
          <ActionButton
            label="申请前台定位（Hook）"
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
