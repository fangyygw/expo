import Head from 'expo-router/head';
import React, { useState } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError, useCaseResult } from '../../registry';
import { DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';

const expected =
  '鸿蒙端无 Web DOM <head> 与 iOS Spotlight/Handoff 能力：expo-router/head 安全降级为空组件（渲染无报错、不触发 DOM 崩溃），Result 清晰说明不支持原因。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const stepLogs: string[] = [];
    assertResult(typeof Head === 'function', 'expo-router/head 默认导出 Head 不是函数组件。');
    assertResult(Head.Provider != null, 'Head.Provider 未导出。');
    stepLogs.push(`[1] 当前平台=${Platform.OS}，Head 与 Head.Provider 导出完整`);

    const isNoopProvider = (Head.Provider as unknown) === React.Fragment;
    stepLogs.push(`[2] Head.Provider === React.Fragment: ${String(isNoopProvider)}`);
    stepLogs.push('[3] 页面已实际挂载 <Head.Provider><Head><title>Expo Router Harmony Head</title></Head></Head.Provider>，未抛出 DOM/原生异常。');
    setLogs(stepLogs);

    if (String(Platform.OS) === 'harmony' || Platform.OS === 'android') {
      assertResult(isNoopProvider, `期望鸿蒙/Android 端 Head.Provider 安全降级为 React.Fragment，实际不符。`);
      throw new CaseConditionError(
        '平台限制（仅支持 Web 文档头与 iOS Handoff/Spotlight）：鸿蒙端与 Android 一致，安全降级为空组件（Head 返回 null、Head.Provider 为 React.Fragment），已验证挂载无崩溃。'
      );
    }

    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="核验 expo-router/head 平台降级"
      precondition="使用项目 Demo，从「路由导航」模块进入本用例页面。"
      steps={[
        '1. 确认本页已正常打开且未因挂载 <Head> 发生白屏或崩溃。',
        '2. 点击「核验 Head 鸿蒙降级行为」。',
        '3. 查看「执行日志」与「Result」，确认清晰说明不支持原因且降级安全。',
      ]}
      expected={expected}
      buttonLabel="核验 Head 鸿蒙降级行为"
      onRun={() => void run(verify)}
      state={state}
      logs={logs}
      beforePanels={
        <Head.Provider>
          <Head>
            <title>Expo Router Harmony Head</title>
          </Head>
        </Head.Provider>
      }
    >
      <DataRow label="当前平台" value={String(Platform.OS)} />
      <DataRow label="Head.Provider 类型" value={(Head.Provider as unknown) === React.Fragment ? 'React.Fragment（安全空实现）' : '平台实现'} />
    </RouterCase>
  );
}
