import * as API from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { useCaseResult } from '../../registry';
import { palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { RouterCase, formatStepLog } from '../RouterCase';
import { labRoute } from '../routerLab';

const expected =
  '前置校验确认 Link.resolveHref 解析出 /router-lab/link；点击声明式链接后进入目标测试路由，系统返回能回到本用例。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);
  const target = labRoute('link', 'navigate');

  async function verify() {
    const resolved = API.Link.resolveHref(target);
    assertResult(typeof API.Link === 'function' || typeof API.Link === 'object', 'Link 组件未导出。');
    assertResult(
      resolved.startsWith('/router-lab/link'),
      `Link.resolveHref 解析异常，期望以 /router-lab/link 开头，实际=${resolved}`
    );
    const stepLogs = [
      `[1] Link 组件导出校验通过`,
      `[2] Link.resolveHref(target) = ${resolved}`,
      '[3] 前置断言通过：请确认已点击「打开声明式链接目标」跳转到目标页并能正常返回。',
    ];
    setLogs(stepLogs);
    return formatStepLog(stepLogs);
  }

  return (
    <RouterCase
      title="跟随声明式测试链接"
      precondition="使用独立 Expo Router 测试应用，从「路由导航」模块进入本用例。"
      steps={[
        '1. 点击蓝色声明式链接「打开声明式链接目标」，确认跳转到 /router-lab/link。',
        '2. 使用系统返回回到本页，再点击「跟随声明式测试链接」执行前置断言并进入人工审核。',
        '3. 核对页面跳转与返回行为符合预期后完成人工判定。',
      ]}
      expected={expected}
      buttonLabel="跟随声明式测试链接"
      onRun={() => void run(verify)}
      state={state}
      manual
      ready={state.phase === 'success'}
      logs={logs}
    >
      <API.Link href={target} style={styles.linkButton}>
        打开声明式链接目标（/router-lab/link）
      </API.Link>
    </RouterCase>
  );
}

const styles = StyleSheet.create({
  linkButton: {
    backgroundColor: palette.signalSoft,
    borderColor: palette.signal,
    borderRadius: 10,
    borderWidth: 1,
    color: palette.signal,
    fontSize: 14,
    fontWeight: '600',
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlign: 'center',
  },
});
