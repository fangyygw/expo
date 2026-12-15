import { getPermissionsAsync, requestPermissionsAsync, useLocationPermissions } from 'expo-maps';
import { Platform } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, json } from '../../ui';
import { MapsSpecPanel } from '../MapsCase';
import { mapsCases } from '../config';
import { assertCondition } from '../helpers';

function validatePermissionShape(res: Awaited<ReturnType<typeof getPermissionsAsync>>) {
  assertCondition(
    res.status === 'granted' || res.status === 'denied' || res.status === 'undetermined',
    `非法权限状态 status=${String(res.status)}`
  );
  assertCondition(typeof res.granted === 'boolean', 'granted 不是布尔值。');
  assertCondition(typeof res.canAskAgain === 'boolean', 'canAskAgain 不是布尔值。');
  assertCondition(res.granted === (res.status === 'granted'), 'granted 与 status 不一致。');
}

export default function MapsPermissionsCase() {
  const spec = mapsCases['F-01-002'];
  const [hookStatus, hookRequest, hookGet] = useLocationPermissions();
  const { state, run } = useCaseResult();

  function runGet() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 地图定位权限实现。');
      }
      const res = await getPermissionsAsync();
      validatePermissionShape(res);
      await hookGet();
      return `getPermissionsAsync()\n${json(res)}`;
    });
  }

  function runRequest() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 地图定位权限实现。');
      }
      const res = await requestPermissionsAsync();
      validatePermissionShape(res);
      await hookGet();
      return `requestPermissionsAsync()\n${json(res)}`;
    });
  }

  function runHookRequest() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 地图定位权限实现。');
      }
      const res = await hookRequest();
      validatePermissionShape(res);
      return `useLocationPermissions()[1]()\n${json(res)}`;
    });
  }

  return (
    <>
      <MapsSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <DataRow
          label="Hook 当前状态"
          value={(
            <Tag tone={hookStatus?.granted ? 'success' : 'neutral'}>
              {hookStatus ? `${hookStatus.status} (canAskAgain=${String(hookStatus.canAskAgain)})` : '未初始化'}
            </Tag>
          )}
        />
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={runGet}
          />
          <ActionButton
            label="请求定位权限"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={runRequest}
          />
          <ActionButton
            label="Hook 请求权限"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={runHookRequest}
          />
        </ActionRow>
        <Note>
          HarmonyOS 端映射为 ohos.permission.LOCATION 与 ohos.permission.APPROXIMATELY_LOCATION；若宿主未声明权限原因，请求弹窗可能受系统策略限制。
        </Note>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
