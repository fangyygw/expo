import * as AppleAuth from 'expo-apple-authentication';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 需手动允许弹窗后调用 signInAsync（refreshAsync/signOutAsync 契约已核对）；Android 与 HarmonyOS 按预期返回 UnavailabilityError。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [allowModal, setAllowModal] = useState(false);

  async function verify() {
    if (Platform.OS !== 'ios') {
      const checks: [string, () => Promise<unknown>][] = [
        ['signInAsync', () => AppleAuth.signInAsync()],
        ['refreshAsync', () => AppleAuth.refreshAsync({ user: 'demo-user' })],
        ['signOutAsync', () => AppleAuth.signOutAsync({ user: 'demo-user' })],
      ];
      for (const [name, fn] of checks) {
        let unavailable = false;
        try {
          await fn();
        } catch (error) {
          const code = (error as { code?: string })?.code ?? '';
          const msg = error instanceof Error ? error.message : String(error);
          unavailable = code === 'ERR_UNAVAILABLE' || /not available/i.test(msg);
        }
        assertResult(unavailable, `不支持平台（${Platform.OS}）${name} 未抛出 UnavailabilityError`);
      }
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持 Apple 登录/刷新/登出（仅 iOS 支持），3 个接口均按预期返回 UnavailabilityError。`
      );
    }

    assertResult(
      typeof AppleAuth.signInAsync === 'function' &&
        typeof AppleAuth.refreshAsync === 'function' &&
        typeof AppleAuth.signOutAsync === 'function',
      '缺少 Apple 登录/刷新/登出接口'
    );
    if (!allowModal) {
      throw new CaseConditionError(
        'iOS 端 signInAsync / refreshAsync / signOutAsync 接口契约校验通过；需先开启「允许弹出系统 Apple ID 登录面板」并在真机登录 Apple ID 后人工完成交互验证。'
      );
    }
    const credential = await AppleAuth.signInAsync({
      requestedScopes: [
        AppleAuth.AppleAuthenticationScope.FULL_NAME,
        AppleAuth.AppleAuthenticationScope.EMAIL,
      ],
    });
    return `signInAsync 完成，user=${credential.user}（请人工核对姓名/邮箱与状态）。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行；iOS 交互式登录需已登录 Apple ID 的设备，默认关闭系统弹窗避免阻塞无人值守校验。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 直接点击「验证登录接口契约」可无弹窗校验。'}</Text>
        <Text>{'2. 如需真机交互登录，先开启「允许弹出系统 Apple ID 登录面板」再执行。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="Apple 登录、刷新与登出交互契约">
        <ActionRow>
          <ActionButton
            label={allowModal ? '已允许弹出登录面板' : '允许弹出系统 Apple ID 登录面板'}
            tone={allowModal ? 'primary' : 'secondary'}
            onPress={() => setAllowModal((prev) => !prev)}
          />
        </ActionRow>
        <ActionButton
          label="验证登录接口契约"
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
