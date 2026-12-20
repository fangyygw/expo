import Constants from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { SpecPanel, StepLog, describeValue, isPlainObject } from '../caseKit';

const expected =
  'Android 上 Constants.platform.android 为对象（versionCode 若存在须为数字）；HarmonyOS/iOS/Web 上该字段为 Android 特有，直接标记条件不满足。';

export default function AndroidPlatformCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const running = state.phase === 'running';

  function verify() {
    setLogs([]);
    void run(async () => {
      if (Platform.OS !== 'android') {
        throw new CaseConditionError(
          'Constants.platform.android 为 Android 特有字段，当前平台为 ' + String(Platform.OS) + '。'
        );
      }
      const steps: string[] = [];
      const android: unknown = Constants.platform?.android;
      assertResult(isPlainObject(android), 'Constants.platform.android 应为对象。');
      assertResult(
        android.versionCode === undefined || typeof android.versionCode === 'number',
        'platform.android.versionCode 应为数字。'
      );
      steps.push('1. platform.android keys=' + describeValue(Object.keys(android)));
      steps.push('2. versionCode=' + describeValue(android.versionCode));
      setLogs(steps);
      return steps.join('\n');
    });
  }

  return (
    <>
      <SpecPanel
        preconditions="仅 Android 设备可满足；其他平台点击后显示条件不满足。"
        steps={[
          '点击「读取 platform.android」。',
          '在 Android 上核对字段取值；其他平台确认 Result 为条件不满足。',
        ]}
        expected={expected}
      />
      <Panel eyebrow="交互测试" title="platform.android 平台清单">
        <ActionButton label="读取 platform.android" disabled={running} onPress={verify} />
        <StepLog lines={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
