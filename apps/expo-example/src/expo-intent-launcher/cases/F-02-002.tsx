import { applicationId } from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Field, Panel } from '../../ui';

const expected =
  '提交合法包名后目标应用显示在前台（本应用包名无需特权权限）；拉起无权限的第三方包或未安装应用时提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [packageName, setPackageName] = useState(applicationId ?? '');
  function verify() {
    if (String(Platform.OS) !== 'harmony' && Platform.OS !== 'android') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持按包名拉起应用（仅 Android 与 HarmonyOS 支持）。`
      );
    }
    const target = packageName.trim();
    if (!/^[A-Za-z][\w]*(?:\.[A-Za-z][\w]*)+$/.test(target)) {
      throw new CaseConditionError('请输入已安装应用的完整包名。');
    }
    try {
      IntentLauncher.openApplication(target);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      const msg = error instanceof Error ? error.message : String(error);
      if (code === 'ERR_INTENT_LAUNCHER_PERMISSION' || code === 'ERR_PACKAGE_NOT_FOUND') {
        throw new CaseConditionError(
          code === 'ERR_INTENT_LAUNCHER_PERMISSION'
            ? `当前运行包（${Platform.OS}）缺少系统特权权限，无法按包名直接拉起第三方应用：${msg}`
            : `目标应用未安装（${target}）：${msg}`
        );
      }
      throw error;
    }
    return `已向系统提交跳转请求：${target}（请人工确认目标应用位于前台）`;
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 或 HarmonyOS 设备（HarmonyOS 按包名拉起第三方应用需要特权权限 GET_BUNDLE_INFO_PRIVILEGED，默认预填本应用包名）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 选择快捷预设或输入完整包名，点击「打开目标应用」。'}</Text>
        <Text>{'2. 若成功调起则确认应用显示在前台；若遇到特权权限或未安装限制则查看 Result 条件说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="按包名打开应用">
        <ActionRow>
          <ActionButton
            label="本应用包名"
            tone={packageName === (applicationId ?? '') ? 'primary' : 'secondary'}
            onPress={() => setPackageName(applicationId ?? '')}
          />
          <ActionButton
            label="自定义第三方包名"
            tone={packageName === 'com.example.thirdparty' ? 'primary' : 'secondary'}
            onPress={() => setPackageName('com.example.thirdparty')}
          />
        </ActionRow>
        <Field
          label="目标应用包名"
          value={packageName}
          onChangeText={setPackageName}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <ActionButton
          label="打开目标应用"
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
