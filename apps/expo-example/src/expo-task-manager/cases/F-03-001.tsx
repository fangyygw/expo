import * as Fetch from 'expo-background-fetch';
import * as Worker from 'expo-background-task';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as Tasks from 'expo-task-manager';
import { useState } from 'react';
import { Text } from 'react-native';

import { clearTestEvents, names, useTestEvents } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';

const kinds = ['worker', 'fetch'] as const;
type Kind = (typeof kinds)[number];

const expected =
  '重复注册只有一条记录且间隔单位正确；点击「开发包立即触发」或「开发探针模拟投递」后下方新增回调记录；注销后状态恢复「未注册」且不再新增回调。';

export default function BackgroundManagerCase() {
  const { state, run } = useCaseResult();
  const busy = state.phase === 'running';
  const events = useTestEvents().filter(
    (event) => event.kind === 'worker' || event.kind === 'fetch'
  );
  const [reports, setReports] = useState({ worker: '未查询', fetch: '未查询' });

  async function inspect(kind: Kind, expectedRegistered?: boolean) {
    const name = names[kind];
    const registered = await Tasks.isTaskRegisteredAsync(name);
    const entries = (await Tasks.getRegisteredTasksAsync()).filter(
      (task) => task.taskName === name
    );
    if (entries.length !== Number(registered)) throw new Error('任务列表与注册状态不一致');
    const options = registered
      ? await Tasks.getTaskOptionsAsync<{ minimumInterval?: number }>(name)
      : null;
    const period = options?.minimumInterval;
    const text = registered
      ? entries[0]?.taskType + ' · ' + period + (kind === 'worker' ? ' 分钟' : ' 秒')
      : '未注册';
    setReports((old) => ({ ...old, [kind]: text }));
    if (expectedRegistered !== undefined && registered !== expectedRegistered)
      throw new Error('实际注册状态不符');
    if (registered && period !== (kind === 'worker' ? 120 : 7200))
      throw new Error('读回的最短间隔不符');
    return `${kind === 'worker' ? '后台任务' : '旧版后台拉取'}：${text}`;
  }

  async function change(kind: Kind, start: boolean) {
    const name = names[kind];
    if (start) {
      if (!Tasks.isTaskDefined(name) || !(await Tasks.isAvailableAsync()))
        throw new CaseConditionError('任务未定义或系统调度不可用。');
      const available =
        kind === 'worker'
          ? (await Worker.getStatusAsync()) === Worker.BackgroundTaskStatus.Available
          : (await Fetch.getStatusAsync()) === Fetch.BackgroundFetchStatus.Available;
      if (!available) throw new CaseConditionError('设备当前限制后台执行。');
      if (!(await Tasks.isTaskRegisteredAsync(name))) clearTestEvents(kind);
      if (kind === 'worker') await Worker.registerTaskAsync(name, { minimumInterval: 120 });
      else await Fetch.registerTaskAsync(name, { minimumInterval: 7200 });
    } else if (await Tasks.isTaskRegisteredAsync(name)) {
      if (kind === 'worker') await Worker.unregisterTaskAsync(name);
      else await Fetch.unregisterTaskAsync(name);
    }
    return inspect(kind, start);
  }

  async function trigger() {
    const all = await Tasks.getRegisteredTasksAsync();
    if (!all.some((task) => task.taskName === names.worker))
      throw new CaseConditionError('请先注册本页「后台任务」。');
    if (all.some((task) => task.taskName !== names.worker))
      throw new CaseConditionError('检测到其他任务。为避免误触发，请先注销其他任务再触发。');
    if (!(await Worker.triggerTaskWorkerForTestingAsync()))
      throw new Error('开发测试触发请求未被接受');
    return '已请求开发触发，请核对下方「最近回调」是否新增记录。此操作无法验证系统定时唤醒。';
  }

  async function triggerFetch() {
    const all = await Tasks.getRegisteredTasksAsync();
    const entry = all.find((task) => task.taskName === names.fetch) as
      | (Tasks.TaskManagerTask & { workId?: number })
      | undefined;
    if (!entry) throw new CaseConditionError('请先注册本页「旧版后台拉取」。');
    const probe = requireOptionalNativeModule<{
      deliverTestWork(id: number, name: string): Promise<string>;
      isWorkPending(eventId: string): boolean;
    }>('ExpoExampleContracts');
    if (!probe || typeof entry.workId !== 'number') {
      throw new CaseConditionError(
        '旧版 expo-background-fetch 上游无公开手动触发 API，模拟投递探针仅在 HarmonyOS 测试宿主可用（iOS 可在 Xcode 触发 Simulate Background Fetch，或等待系统后台调度）。'
      );
    }
    const eventId = await probe.deliverTestWork(entry.workId, names.fetch);
    const until = Date.now() + 3500;
    while (probe.isWorkPending(eventId) && Date.now() < until) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (probe.isWorkPending(eventId)) {
      throw new Error('已投递模拟事件，但超时未收到任务完成回执');
    }
    return '已通过示例探针模拟投递，请核对下方「最近回调」是否新增记录（真实系统调度仍需等待系统周期唤醒）。';
  }

  return (
    <>
      <Panel eyebrow="用例说明" title="后台任务的注册与投递">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'已安装启用后台调度能力（iOS BGTaskScheduler / Android WorkManager / HarmonyOS WorkScheduler）的开发版示例应用，且当前应用未处于系统后台受限状态。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Note>
          {'1. 在「后台任务」卡片依次点击「查询」→「注册」→ 再次点击「注册」并「查询」，核对仅存在一条记录且间隔为 120 分钟。'}
        </Note>
        <Note>
          {'2. 开发包下点击「开发包立即触发」，观察「最近回调」是否新增一条含当前时间与 active 状态的执行记录。'}
        </Note>
        <Note>
          {'3. 在「旧版后台拉取」注册后，开发包下可点击「开发探针模拟投递」验证即时回调与回执，或退到后台等待系统调度（鸿蒙循环任务最短周期为 2 小时，系统可能延迟调度）。'}
        </Note>
        <Note>
          {'4. 测试完成后务必逐项点击「注销」并点「查询」确认恢复「未注册」，避免残留任务影响后续用例。'}
        </Note>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      {kinds.map((kind) => (
        <Panel
          key={kind}
          eyebrow="交互测试"
          title={kind === 'worker' ? '后台任务' : '旧版后台拉取'}>
          <DataRow label="入口定义" value={Tasks.isTaskDefined(names[kind]) ? '已定义' : '缺失'} />
          <DataRow label="注册状态" value={reports[kind]} />
          <ActionRow>
            <ActionButton
              label="查询"
              disabled={busy}
              onPress={() => void run(() => inspect(kind))}
            />
            <ActionButton
              label="注册"
              disabled={busy}
              onPress={() => void run(() => change(kind, true))}
            />
            <ActionButton
              label="注销"
              disabled={busy}
              tone="secondary"
              onPress={() => void run(() => change(kind, false))}
            />
          </ActionRow>
          {kind === 'worker' && __DEV__ && (
            <ActionButton
              label="开发包立即触发"
              disabled={busy}
              onPress={() => void run(trigger)}
            />
          )}
          {kind === 'fetch' && __DEV__ && (
            <ActionButton
              label="开发探针模拟投递"
              disabled={busy}
              onPress={() => void run(triggerFetch)}
            />
          )}
          <DataRow
            label="最近回调"
            value={
              events
                .filter((e) => e.kind === kind)
                .slice(0, 5)
                .map((e) => e.text)
                .join('\n') || '尚未收到'
            }
          />
        </Panel>
      ))}
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          manual
          ready={state.phase === 'success' && events.length > 0}
          expected={expected}
        />
      </Panel>
    </>
  );
}
