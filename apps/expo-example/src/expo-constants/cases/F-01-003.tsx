import Constants, { AppOwnership, ExecutionEnvironment, UserInterfaceIdiom } from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { SpecPanel, StepLog, describeValue, isPlainObject } from '../caseKit';

const expected =
  '枚举取值与官方定义一致；executionEnvironment 为合法枚举值且 appOwnership 为 null；debugMode/isHeadless/sessionId 等运行时字段类型正确；expoConfig 含 slug，easConfig/expoGoConfig/manifest2/expoRuntimeVersion/intentUri 等可选字段类型合法。';

function isOptionalString(value: unknown) {
  return value === undefined || value === null || typeof value === 'string';
}

export default function RuntimeEnvironmentCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const running = state.phase === 'running';

  function verify() {
    setLogs([]);
    void run(async () => {
      const steps: string[] = [];
      const push = (line: string) => {
        steps.push(line);
        setLogs([...steps]);
      };

      // 1. Enums
      assertResult(AppOwnership.Expo === 'expo', 'AppOwnership.Expo 取值异常。');
      assertResult(
        ExecutionEnvironment.Bare === 'bare' &&
          ExecutionEnvironment.Standalone === 'standalone' &&
          ExecutionEnvironment.StoreClient === 'storeClient',
        'ExecutionEnvironment 枚举取值异常。'
      );
      assertResult(
        UserInterfaceIdiom.Handset === 'handset' &&
          UserInterfaceIdiom.Tablet === 'tablet' &&
          UserInterfaceIdiom.Desktop === 'desktop' &&
          UserInterfaceIdiom.TV === 'tv' &&
          UserInterfaceIdiom.Unsupported === 'unsupported',
        'UserInterfaceIdiom 枚举取值异常。'
      );
      push('1. 枚举 AppOwnership/ExecutionEnvironment/UserInterfaceIdiom: OK');

      // 2. executionEnvironment + appOwnership
      const environments: string[] = Object.values(ExecutionEnvironment);
      assertResult(
        environments.includes(Constants.executionEnvironment),
        'executionEnvironment 不是合法枚举值: ' + describeValue(Constants.executionEnvironment)
      );
      if (String(Platform.OS) === 'harmony') {
        assertResult(
          Constants.executionEnvironment === ExecutionEnvironment.Bare,
          'HarmonyOS 下 executionEnvironment 应为 bare。'
        );
      }
      assertResult(Constants.appOwnership === null, 'appOwnership 在非 Expo Go 环境应为 null。');
      push(
        '2. executionEnvironment=' +
          Constants.executionEnvironment +
          ', appOwnership=' +
          describeValue(Constants.appOwnership)
      );

      // 3. Runtime flags
      if (Platform.OS === 'android') {
        assertResult(
          Constants.debugMode === undefined || typeof Constants.debugMode === 'boolean',
          'Android Bare 环境下 debugMode 应为 boolean 或 undefined。'
        );
        assertResult(
          Constants.isHeadless === undefined || Constants.isHeadless === false,
          'Android Bare 环境下 isHeadless 应为 false 或 undefined。'
        );
      } else {
        assertResult(typeof Constants.debugMode === 'boolean', 'debugMode 应为 boolean。');
        assertResult(Constants.isHeadless === false, 'isHeadless 在前台运行时应为 false。');
      }
      assertResult(
        typeof Constants.sessionId === 'string' && Constants.sessionId.length > 0,
        'sessionId 应为非空字符串。'
      );
      assertResult(
        Constants.isDetached === undefined || typeof Constants.isDetached === 'boolean',
        'isDetached 应为 boolean 或 undefined。'
      );
      push(
        '3. debugMode=' +
          describeValue(Constants.debugMode) +
          ', isHeadless=' +
          describeValue(Constants.isHeadless) +
          ', isDetached=' +
          describeValue(Constants.isDetached) +
          ', sessionId.length=' +
          String(Constants.sessionId.length)
      );

      // 4. Legacy / Expo Go only fields
      assertResult(isOptionalString(Constants.expoVersion), 'expoVersion 类型异常。');
      assertResult(isOptionalString(Constants.experienceUrl), 'experienceUrl 类型异常。');
      assertResult(isOptionalString(Constants.linkingUri), 'linkingUri 类型异常。');
      assertResult(
        Constants.deviceYearClass === undefined ||
          Constants.deviceYearClass === null ||
          typeof Constants.deviceYearClass === 'number',
        'deviceYearClass 类型异常。'
      );
      push(
        '4. expoVersion=' +
          describeValue(Constants.expoVersion) +
          ', experienceUrl=' +
          describeValue(Constants.experienceUrl) +
          ', linkingUri=' +
          describeValue(Constants.linkingUri) +
          ', deviceYearClass=' +
          describeValue(Constants.deviceYearClass)
      );

      // 5. Manifest-derived fields
      const expoConfig = Constants.expoConfig;
      assertResult(
        expoConfig !== null && expoConfig.slug === 'expo-example',
        'expoConfig 为空或 slug 不是 expo-example。'
      );
      assertResult(
        Constants.easConfig === null || isPlainObject(Constants.easConfig),
        'easConfig 应为对象或 null。'
      );
      assertResult(
        Constants.expoGoConfig === null || isPlainObject(Constants.expoGoConfig),
        'expoGoConfig 应为对象或 null。'
      );
      assertResult(
        Constants.manifest2 === null || isPlainObject(Constants.manifest2),
        'manifest2 应为对象或 null。'
      );
      push(
        '5. expoConfig.slug=' +
          expoConfig.slug +
          ', easConfig=' +
          (Constants.easConfig === null ? 'null' : 'object') +
          ', expoGoConfig=' +
          (Constants.expoGoConfig === null ? 'null' : 'object') +
          ', manifest2=' +
          (Constants.manifest2 === null ? 'null' : 'object')
      );

      // 6. Conditional native fields
      const runtimeVersion = Constants.expoRuntimeVersion;
      assertResult(
        isOptionalString(runtimeVersion) &&
          (typeof runtimeVersion !== 'string' || runtimeVersion.length > 0),
        'expoRuntimeVersion 应为非空字符串、null 或 undefined。'
      );
      const intentUri = Constants.intentUri;
      assertResult(
        intentUri === undefined || (typeof intentUri === 'string' && intentUri.length > 0),
        'intentUri 应为非空字符串或 undefined。'
      );
      push(
        '6. expoRuntimeVersion=' +
          describeValue(runtimeVersion) +
          ', intentUri=' +
          describeValue(intentUri)
      );

      return steps.join('\n');
    });
  }

  return (
    <>
      <SpecPanel
        preconditions="在真机上以前台方式打开 expo-example（非 Expo Go）。"
        steps={[
          '点击「校验运行环境字段」。',
          '逐行核对步骤日志中的枚举与字段取值。',
          '确认 Result 自动判定为 PASS。',
        ]}
        expected={expected}
      />
      <Panel eyebrow="交互测试" title="运行环境标识与枚举">
        <ActionButton label="校验运行环境字段" disabled={running} onPress={verify} />
        <StepLog lines={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
