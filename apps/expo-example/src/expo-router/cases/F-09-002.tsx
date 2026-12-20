import * as API from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, useCaseResult } from '../../registry';
import { DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  'Link.Preview / Link.Menu / Link.AppleZoom / usePreventZoomTransitionDismissal 为 iOS 专属原生交互能力；鸿蒙端应正常导出、调用不崩溃，并在 Result 清晰说明 iOS 专属限制。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const isPreview = API.useIsPreview();
  API.usePreventZoomTransitionDismissal();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    const subApis: [string, unknown][] = [
      ['Link.Menu', API.Link.Menu],
      ['Link.MenuAction', API.Link.MenuAction],
      ['Link.Preview', API.Link.Preview],
      ['Link.Trigger', API.Link.Trigger],
      ['Link.AppleZoom', API.Link.AppleZoom],
      ['Link.AppleZoomTarget', API.Link.AppleZoomTarget],
      ['usePreventZoomTransitionDismissal', API.usePreventZoomTransitionDismissal],
    ];
    for (const [name, value] of subApis) {
      assertResult(typeof value === 'function' || typeof value === 'object', `${name} 未导出。`);
    }
    assertResult(isPreview === false, '非预览态页面 useIsPreview() 应返回 false。');
    stepLogs.push(`[1] 全部 ${subApis.length} 个 iOS 预览/缩放子 API 导出完整`);
    stepLogs.push('[2] usePreventZoomTransitionDismissal() 在组件内调用无异常，useIsPreview() === false');
    setLogs(stepLogs);

    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        `平台限制（iOS 专属 UIContextMenu 预览与 UIViewController Zoom Transition）：当前平台为 ${String(Platform.OS)}，原生预览与苹果缩放转场不可用，已验证安全降级无崩溃。`
      );
    }

    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="核验 iOS 专属链接预览与缩放转场降级"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 点击「核验 Link 预览与缩放转场降级」。',
        '2. 查看「执行日志」确认全部子导出及 Hook 调用无报错。',
        '3. 确认「Result」显示「条件不满足」并说明 iOS 专属能力限制。',
      ]}
      expected={expected}
      buttonLabel="核验 Link 预览与缩放转场降级"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
    >
      <DataRow label="当前平台" value={String(Platform.OS)} />
      <DataRow label="useIsPreview()" value={String(isPreview)} />
    </RouterCase>
  );
}
