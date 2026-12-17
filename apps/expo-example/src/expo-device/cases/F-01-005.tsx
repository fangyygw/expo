import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回布尔值，并与系统对当前应用的授权开关一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError('此接口仅适用于 Android。');
    const allowed = await Device.isSideLoadingEnabledAsync();
    assertResult(typeof allowed === 'boolean', '返回值不是布尔值。');
    return '系统当前允许此应用请求安装外部软件包：' + allowed;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 Android。测试包需要声明 REQUEST_INSTALL_PACKAGES。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取外部应用安装权限」，记下 true 或 false。"}</Text>
        <Text>{"2. 在系统的安装未知应用权限页面修改此测试包的开关，返回后再次读取。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取外部应用安装权限"}>
        <ActionButton
          label={"读取外部应用安装权限"}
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
