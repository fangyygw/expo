import { Platform, Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { demoEventName } from '../metricsChecks';

const expected =
  '只存在一条对应的启动标记，毫秒值非负且类别符合当前平台定义（HarmonyOS 为 loadTime，Android / iOS 为 appStartup）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const isHarmony = String(Platform.OS) === 'harmony';
    const expectedName = isHarmony ? 'firstRender' : 'timeToFirstRender';
    const expectedCategory = isHarmony ? 'loadTime' : 'appStartup';
    API.default.markFirstRender();
    API.default.markFirstRender();
    if (!isHarmony) {
      API.default.logEvent(demoEventName());
    }
    const readRows = async () =>
      (await API.default.getMainSession().getMetrics()).filter(
        (metric) => metric.name === expectedName
      );
    let rows = await readRows();
    for (let attempt = 0; !rows.length && attempt < 30; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      rows = await readRows();
    }
    if (!isHarmony && rows.length === 0) {
      throw new CaseConditionError(
        '当前进程已结束启动采集窗口（markInteractive 已调用或系统预热启动），请冷启动应用后优先执行本用例。'
      );
    }
    const row = rows[0];
    assertResult(
      rows.length === 1 && row && Number.isFinite(row.value) && row.value >= 0,
      '标记没有记录、重复或耗时无效。'
    );
    assertResult(
      row.category === expectedCategory,
      `首次渲染指标 category 应为 ${expectedCategory}。`
    );
    return `连续调用 2 次 markFirstRender()\n去重记录数：${rows.length}\nname：${row.name}；category：${row.category}；耗时：${row.value} ms`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对首次渲染标记」。程序连续调用两次 markFirstRender() 并从主会话读取标记。'}</Text>
        <Text>{'2. 查看「执行结果」，确认只记录 1 条且耗时非负。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对首次渲染标记">
        <ActionButton
          label="核对首次渲染标记"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
