import { useState } from 'react';
import { Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { SAMPLE_WIDGET_NAME, sampleCounterWidget } from '../SampleCounterWidget';
import { widgetsSpecStyles } from '../WidgetsCase';
import { widgetsCases } from '../config';
import { BASE_WIDGET_PROPS, assertWidgetsRuntimeReady } from '../helpers';

const SIX_MINUTES_MS = 6 * 60_000;

export default function WidgetsDesktopCardsInspectCase() {
  const spec = widgetsCases['F-04-002'];
  const { state, run } = useCaseResult();

  const [count, setCount] = useState<number>(1);
  const [entryCount, setEntryCount] = useState<number | null>(null);
  const [timelineSummary, setTimelineSummary] = useState<string>('尚未读取');

  async function refreshTimeline() {
    await run(async () => {
      assertWidgetsRuntimeReady();
      const timeline = await sampleCounterWidget.getTimeline();
      setEntryCount(timeline.length);
      const summary = timeline.length > 0
        ? timeline.map(item => `t=${String(item.date instanceof Date ? item.date.getTime() : item.date)}, props=${JSON.stringify(item.props)}`).join('\n')
        : '空（尚未写入快照）';
      setTimelineSummary(summary);
      return `已通过公开 getTimeline() 读取 ${String(timeline.length)} 条时间线条目。`;
    });
  }

  function pushSnapshot() {
    void run(() => {
      assertWidgetsRuntimeReady();
      const nextCount = count + 1;
      setCount(nextCount);
      sampleCounterWidget.updateSnapshot({
        ...BASE_WIDGET_PROPS,
        count: nextCount,
        note: `手动推送 #${String(nextCount)}`,
      });
      return `已推送快照（widget=${SAMPLE_WIDGET_NAME}, count=${String(nextCount)}）；若桌面已加卡请返回桌面目检更新`;
    });
  }

  function pushSixMinuteTimeline() {
    void run(() => {
      assertWidgetsRuntimeReady();
      const now = Date.now();
      sampleCounterWidget.updateTimeline([
        { date: new Date(now), props: { ...BASE_WIDGET_PROPS, count, note: '当前条目' } },
        { date: new Date(now + SIX_MINUTES_MS), props: { ...BASE_WIDGET_PROPS, count: count + 1, note: '6 分钟后自动换条' } },
      ]);
      return '已排程 2 条时间线（立即 / +6 分钟，满足 HarmonyOS 5 分钟刷新下限）；若桌面已加卡，6 分钟后目检换条';
    });
  }

  function triggerReloadAll() {
    void run(() => {
      const nativeModule = assertWidgetsRuntimeReady();
      nativeModule.reloadAllWidgets?.();
      return '已触发原生 reloadAllWidgets()，无桌面卡片时按预期执行安全 no-op';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={widgetsSpecStyles.specBlock}>
          <Text style={widgetsSpecStyles.specHeading}>前置条件</Text>
          <Text style={widgetsSpecStyles.specText}>{spec.precondition}</Text>
        </View>
        <View style={widgetsSpecStyles.specBlock}>
          <Text style={widgetsSpecStyles.specHeading}>测试步骤</Text>
          <Text style={widgetsSpecStyles.specText}>{spec.steps}</Text>
        </View>
        <View style={widgetsSpecStyles.specBlock}>
          <Text style={widgetsSpecStyles.specHeading}>预期结果</Text>
          <Text style={widgetsSpecStyles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <Note>
          未在 app.json 启用 expo-widgets 插件并添加桌面卡片时，推送与重载均保持安全 no-op 不崩溃；可通过公开 getTimeline() 核对当前快照条目。
        </Note>
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={() => void refreshTimeline()}
          />
          <ActionButton
            label="推送测试快照"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={pushSnapshot}
          />
          <ActionButton
            label="排程 6 分钟换条"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={pushSixMinuteTimeline}
          />
          <ActionButton
            label="全量重载"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={triggerReloadAll}
          />
        </ActionRow>
        <DataRow label="时间线条目数" value={entryCount === null ? '尚未读取' : String(entryCount)} />
        <DataRow label="当前计数快照" value={String(count)} />
        <DataRow label="时间线明细" value={timelineSummary} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
