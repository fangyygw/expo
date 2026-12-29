import * as API from 'expo-notifications';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  '二次确认后调用 unregisterForNotificationsAsync；未配置推送时提示条件不满足，完成后需用推送服务复核停止投递。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [approved, setApproved] = useState(false);

  async function verify() {
    if (!approved) {
      throw new CaseConditionError('只在专用测试安装执行，请先点击「确认注销当前测试安装」。');
    }
    try {
      await API.unregisterForNotificationsAsync();
    } catch (error) {
      const code = (error as { code?: string })?.code;
      const message = error instanceof Error ? error.message : String(error);
      if (
        code === 'ERR_PUSH_NOT_CONFIGURED' ||
        code === 'ERR_PUSH_UNAVAILABLE' ||
        code === 'ERR_PUSH_NETWORK' ||
        /pushKitEnabled|not configured|entitlement|aps-environment|not supported in the simulator|FirebaseApp is not initialized|googleServicesFile|Firebase Messaging|FIS_AUTH_ERROR/i.test(
          message
        )
      ) {
        throw new CaseConditionError(`当前宿主或设备环境（${Platform.OS}）未启用推送服务，无法执行注销：${message}`);
      }
      throw error;
    }
    return '原生注销接口已完成。请用专用测试服务验证停止投递。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅使用已配置远程推送的专用测试包执行；未配置 Push Kit / Firebase / APNs 时返回条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 先点击「确认注销当前测试安装」完成二次确认。'}</Text>
        <Text>{'2. 再点击「注销当前测试安装的推送注册」，在「执行结果」核对返回状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="注销当前测试安装的推送注册">
        <ActionButton
          label={approved ? '已确认，点击取消确认' : '确认注销当前测试安装'}
          tone="secondary"
          onPress={() => setApproved(!approved)}
          disabled={state.phase === 'running'}
        />
        <ActionButton
          label="注销当前测试安装的推送注册"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual={state.phase === 'success'} ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
