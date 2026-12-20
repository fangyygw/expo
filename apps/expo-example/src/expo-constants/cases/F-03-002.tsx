import Constants, { UserInterfaceIdiom } from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { SpecPanel, StepLog, describeValue, isPlainObject } from '../caseKit';

const expected =
  'iOS 上 Constants.platform.ios 含 platform/systemVersion 字符串与合法 userInterfaceIdiom；HarmonyOS/Android/Web 上该字段为 iOS 特有，直接标记条件不满足。';

export default function IosPlatformCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const running = state.phase === 'running';

  function verify() {
    setLogs([]);
    void run(async () => {
      if (Platform.OS !== 'ios') {
        throw new CaseConditionError(
          'Constants.platform.ios 为 iOS 特有字段，当前平台为 ' + String(Platform.OS) + '。'
        );
      }
      const steps: string[] = [];
      const ios: unknown = Constants.platform?.ios;
      assertResult(isPlainObject(ios), 'Constants.platform.ios 应为对象。');
      assertResult(typeof ios.platform === 'string', 'platform.ios.platform 应为字符串。');
      assertResult(typeof ios.systemVersion === 'string', 'platform.ios.systemVersion 应为字符串。');
      const idioms: unknown[] = Object.values(UserInterfaceIdiom);
      assertResult(idioms.includes(ios.userInterfaceIdiom), 'userInterfaceIdiom 不是合法枚举值。');
      steps.push('1. platform=' + describeValue(ios.platform));
      steps.push('2. systemVersion=' + describeValue(ios.systemVersion));
      steps.push('3. userInterfaceIdiom=' + describeValue(ios.userInterfaceIdiom));
      steps.push('4. model=' + describeValue(ios.model) + ', buildNumber=' + describeValue(ios.buildNumber));
      setLogs(steps);
      return steps.join('\n');
    });
  }

  return (
    <>
      <SpecPanel
        preconditions="仅 iOS 设备可满足；其他平台点击后显示条件不满足。"
        steps={['点击「读取 platform.ios」。', '在 iOS 上核对字段取值；其他平台确认 Result 为条件不满足。']}
        expected={expected}
      />
      <Panel eyebrow="交互测试" title="platform.ios 平台清单">
        <ActionButton label="读取 platform.ios" disabled={running} onPress={verify} />
        <StepLog lines={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
