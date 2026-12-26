import * as AppleAuth from 'expo-apple-authentication';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 正常注册/移除 addRevokeListener 并渲染 AppleAuthenticationButton；Android 与 HarmonyOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [showButton, setShowButton] = useState(false);

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 Apple 登录按钮与凭据吊销监听（仅 iOS 支持）。`
      );
    }
    const sub = AppleAuth.addRevokeListener(() => {});
    try {
      assertResult(typeof sub.remove === 'function', 'addRevokeListener 缺少 remove() 方法');
      setShowButton(true);
      await new Promise((r) => setTimeout(r, 200));
      return 'addRevokeListener 注册/移除正常，AppleAuthenticationButton 已挂载渲染（SIGN_IN / BLACK）。';
    } finally {
      sub.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行：iOS 验证原生按钮与吊销事件监听；Android 与 HarmonyOS 报条件不满足。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证监听与渲染按钮」。'}</Text>
        <Text>{'2. 在 iOS 上观察 Apple 原生登录按钮显示及 Result 输出。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="凭据吊销监听 addRevokeListener 与原生登录按钮渲染">
        <ActionButton
          label="验证监听与渲染按钮"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {Platform.OS === 'ios' && showButton && (
          <AppleAuth.AppleAuthenticationButton
            buttonType={AppleAuth.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuth.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={8}
            style={{ width: 200, height: 44, marginTop: 8 }}
            onPress={() => {}}
          />
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
