import Constants, { UserInterfaceIdiom } from 'expo-constants';
import { useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { SpecPanel, StepLog, describeValue, isPlainObject } from '../caseKit';

const expected =
  'iOS 上 Constants.platform.ios 为对象（Bare/独立构建含 buildNumber 字符串或 null，可选兼容字段若存在须符合类型定义）；HarmonyOS/Android/Web 上该字段为 iOS 特有，直接标记条件不满足。';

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
      assertResult(
        ios.buildNumber === undefined ||
          ios.buildNumber === null ||
          (typeof ios.buildNumber === 'string' && ios.buildNumber.length > 0),
        'platform.ios.buildNumber 应为非空字符串或 null。'
      );
      assertResult(
        ios.platform === undefined || typeof ios.platform === 'string',
        'platform.ios.platform 若存在应为字符串。'
      );
      assertResult(
        ios.systemVersion === undefined || typeof ios.systemVersion === 'string',
        'platform.ios.systemVersion 若存在应为字符串。'
      );
      assertResult(
        ios.model === undefined || ios.model === null || typeof ios.model === 'string',
        'platform.ios.model 若存在应为字符串或 null。'
      );
      const idioms: unknown[] = Object.values(UserInterfaceIdiom);
      assertResult(
        ios.userInterfaceIdiom === undefined || idioms.includes(ios.userInterfaceIdiom),
        'userInterfaceIdiom 若存在须为合法枚举值。'
      );
      steps.push('1. platform.ios keys=' + describeValue(Object.keys(ios)));
      steps.push('2. buildNumber=' + describeValue(ios.buildNumber));
      steps.push(
        '3. 可选兼容字段: platform=' +
          describeValue(ios.platform) +
          ', systemVersion=' +
          describeValue(ios.systemVersion) +
          ', userInterfaceIdiom=' +
          describeValue(ios.userInterfaceIdiom) +
          ', model=' +
          describeValue(ios.model)
      );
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
