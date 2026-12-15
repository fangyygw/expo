import * as Fetch from 'expo-background-fetch';
import * as Worker from 'expo-background-task';
import * as Tasks from 'expo-task-manager';
import { useState } from 'react';
import { Text } from 'react-native';

import { clearTestEvents, names, useTestEvents } from '../../backgroundTestTasks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';

const kinds = ['worker', 'fetch'] as const;
type Kind = (typeof kinds)[number];

export default function BackgroundManagerCase() {
  const { state, run } = useCaseResult();
  const busy = state.phase === 'running';
  const events = useTestEvents().filter(
    (event) => event.kind === 'worker' || event.kind === 'fetch'
  );
  const [reports, setReports] = useState({ worker: '未查询', fetch: '未查询' });

  async function inspect(kind: Kind, expected?: boolean) {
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
    if (expected !== undefined && registered !== expected) throw new Error('实际注册状态不符');
    if (registered && period !== (kind === 'worker' ? 120 : 7200))
      throw new Error('读回的最短间隔不符');
    return text;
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
      throw new CaseConditionError('请先注册本页后台任务。');
    if (all.some((task) => task.taskName !== names.worker))
      throw new CaseConditionError('检测到其他任务。为避免误触发，已跳过。');
    if (!(await Worker.triggerTaskWorkerForTestingAsync()))
      throw new Error('开发测试触发请求未被接受');
    return '已请求开发触发，请核对下方是否新增回调。此操作无法验证系统定时唤醒。';
  }

  return (
    <>
      <Panel eyebrow="用例说明" title="后台任务的注册与投递">
        <Text>测试步骤</Text>
        <Note>
          1. 查询状态，注册后台任务，再次注册并查询。开发包可单独触发该任务，检查回调时间。
        </Note>
        <Note>
          2.
          可选注册旧版拉取。退到桌面，等待系统实际调度后回来观察。最短间隔均为两小时，调度可能延迟。旧版用例不联网。
        </Note>
        <Note>
          3.
          注册会在离开页面后保留，测试完成请逐项注销并复查。回调记录仅在本进程保留，重开应用时收到的事件可能是延迟补投。
        </Note>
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
          ready={events.length > 0}
          expected="重复注册只有一条记录，间隔单位正确。对照设备时间和应用状态区分开发触发与系统投递。注销后记录消失且不再新增回调。"
        />
      </Panel>
    </>
  );
}
