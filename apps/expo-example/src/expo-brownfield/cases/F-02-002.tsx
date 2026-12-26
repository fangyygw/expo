import * as Brownfield from 'expo-brownfield';
import { useState } from 'react';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'setNativeBackEnabled(true/false) 调用正常且已恢复；独立示例应用默认不调用 popToNative 避免直接退出应用。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [allowPop, setAllowPop] = useState(false);

  async function verify() {
    try {
      Brownfield.setNativeBackEnabled(true);
      Brownfield.setNativeBackEnabled(false);
    } finally {
      Brownfield.setNativeBackEnabled(false);
    }
    assertResult(typeof Brownfield.popToNative === 'function', '缺少 popToNative 方法');
    if (!allowPop) {
      throw new CaseConditionError(
        'setNativeBackEnabled(true/false) 与 popToNative 函数契约校验通过；当前为独立示例应用（无外层混合宿主父页面），默认不触发退出容器的 popToNative() 调用。'
      );
    }
    Brownfield.popToNative(false);
    return '已调用 popToNative(false)，请观察宿主返回行为。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS）。独立应用环境下调用 popToNative 会退出当前容器。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证返回开关与退出契约」（默认不触发退出）。'}</Text>
        <Text>{'2. 如在混合宿主内调试，可先开启「允许调用 popToNative」再执行。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="原生返回开关与 popToNative 宿主退出保护">
        <ActionRow>
          <ActionButton
            label={allowPop ? '已允许调用 popToNative' : '允许调用 popToNative（慎点）'}
            tone={allowPop ? 'danger' : 'secondary'}
            onPress={() => setAllowPop((prev) => !prev)}
          />
        </ActionRow>
        <ActionButton
          label="验证返回开关与退出契约"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
