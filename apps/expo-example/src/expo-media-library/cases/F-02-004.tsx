import { Text } from 'react-native';
import { getPermissionsAsync, presentPermissionsPicker } from 'expo-media-library';
import { CaseConditionError } from '../../registry';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "系统显示有限照片选择面板。返回后回显 accessPrivileges。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const permission = await getPermissionsAsync();
    if (permission.accessPrivileges !== 'limited') {
      throw new CaseConditionError('请先在系统设置将照片权限改为有限访问。');
    }
    await presentPermissionsPicker(['photo']);
    return 'accessPrivileges：' + (await getPermissionsAsync()).accessPrivileges;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"iOS 或 Android 14+，并已授予有限照片权限。鸿蒙宿主能否显示该面板待点测。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「调整有限照片授权」。"}</Text>
        <Text>{"2. 在系统面板选择一张测试照片或取消，回到页面核对授权范围。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"调整有限照片授权"}>
        <ActionButton
          label={"调整有限照片授权"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
