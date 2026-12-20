import Constants from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { SpecPanel, StepLog, describeValue, isPlainObject } from '../caseKit';

const expected =
  'HarmonyOS 上 Constants.platform.harmony 为对象，bundleName/versionName/osFullName 为非空字符串、versionCode 为非负整数，且 bundleName 与 app.json harmony.bundleName 一致；其他平台标记条件不满足。';

export default function HarmonyPlatformCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const running = state.phase === 'running';

  function verify() {
    setLogs([]);
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError(
          'platform.harmony 仅在 HarmonyOS 上提供，当前平台为 ' + Platform.OS + '。'
        );
      }
      const steps: string[] = [];
      const push = (line: string) => {
        steps.push(line);
        setLogs([...steps]);
      };

      const platform = Constants.platform;
      assertResult(isPlainObject(platform), 'Constants.platform 应为对象。');
      push('1. platform keys=' + describeValue(Object.keys(platform)));

      const harmony = platform.harmony;
      assertResult(isPlainObject(harmony), 'Constants.platform.harmony 应为对象。');
      const bundleName = harmony.bundleName;
      const versionName = harmony.versionName;
      const versionCode = harmony.versionCode;
      const osFullName = harmony.osFullName;
      assertResult(
        typeof bundleName === 'string' && bundleName.length > 0,
        'platform.harmony.bundleName 应为非空字符串。'
      );
      push('2. bundleName=' + bundleName);
      assertResult(
        typeof versionName === 'string' && versionName.length > 0,
        'platform.harmony.versionName 应为非空字符串。'
      );
      assertResult(
        typeof versionCode === 'number' && Number.isInteger(versionCode) && versionCode >= 0,
        'platform.harmony.versionCode 应为非负整数。'
      );
      push('3. versionName=' + versionName + ', versionCode=' + String(versionCode));
      assertResult(
        typeof osFullName === 'string' && osFullName.length > 0,
        'platform.harmony.osFullName 应为非空字符串。'
      );
      push('4. osFullName=' + osFullName);

      const config: unknown = Constants.expoConfig;
      const harmonyConfig = isPlainObject(config) ? config.harmony : undefined;
      const configuredBundle = isPlainObject(harmonyConfig) ? harmonyConfig.bundleName : undefined;
      if (typeof configuredBundle === 'string' && configuredBundle.length > 0) {
        assertResult(
          configuredBundle === bundleName,
          'bundleName 与 app.json harmony.bundleName 不一致: ' + configuredBundle
        );
        push('5. 与 app.json harmony.bundleName 一致');
      } else {
        push('5. app.json 未声明 harmony.bundleName，跳过一致性比对');
      }
      const configuredVersionCode = isPlainObject(harmonyConfig) ? harmonyConfig.versionCode : undefined;
      if (typeof configuredVersionCode === 'number') {
        assertResult(
          configuredVersionCode === versionCode,
          'versionCode 与 app.json harmony.versionCode 不一致: ' + String(configuredVersionCode)
        );
        push('6. versionCode 与 app.json harmony.versionCode 一致');
      }

      return steps.join('\n');
    });
  }

  return (
    <>
      <SpecPanel
        preconditions="在 HarmonyOS 真机上打开 expo-example。"
        steps={[
          '点击「读取 platform.harmony」。',
          '核对 bundleName/versionName/versionCode 与应用信息页一致，osFullName 与系统版本一致。',
          '确认 Result 自动判定为 PASS。',
        ]}
        expected={expected}
      />
      <Panel eyebrow="交互测试" title="platform.harmony 平台清单">
        <ActionButton label="读取 platform.harmony" disabled={running} onPress={verify} />
        <StepLog lines={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
