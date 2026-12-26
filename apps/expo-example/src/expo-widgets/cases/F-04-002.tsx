import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { SAMPLE_WIDGET_NAME, sampleCounterWidget } from '../SampleCounterWidget';
import { widgetsSpecStyles } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  assertWidgetsRuntimeReady,
  readDebugFormRecords,
  type FormRecordInfo,
} from '../helpers';

const SIX_MINUTES_MS = 6 * 60_000;

export default function WidgetsDesktopCardsInspectCase() {
  const spec = widgetsCases['F-04-002'];
  const { state, run } = useCaseResult();

  const [count, setCount] = useState<number>(1);
  const [formCount, setFormCount] = useState<number | null>(null);
  const [recordsSummary, setRecordsSummary] = useState<string>('尚未刷新');

  function runGuard(action: () => string) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError(`此用例用于检查 HarmonyOS 桌面卡片注册表与推送，当前平台（${Platform.OS}）不适用。`);
      }
      return action();
    });
  }

  function refreshRegistry() {
    runGuard(() => {
      const nativeModule = assertWidgetsRuntimeReady();
      const total = typeof nativeModule.debugFormIdsCount === 'function' ? nativeModule.debugFormIdsCount() : 0;
      const records: FormRecordInfo[] = readDebugFormRecords(nativeModule);
      setFormCount(total);
      const summary = records.length > 0
        ? records.map(item => `${item.widgetName}#${item.formId}(dim=${String(item.dimension ?? '-')})`).join('; ')
        : '空（当前桌面未添加本应用服务卡片）';
      setRecordsSummary(summary);
      return `注册表共 ${String(total)} 张桌面卡片；明细：${summary}`;
    });
  }

  function pushSnapshot() {
    runGuard(() => {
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
    runGuard(() => {
      assertWidgetsRuntimeReady();
      const now = Date.now();
      sampleCounterWidget.updateTimeline([
        { date: new Date(now), props: { ...BASE_WIDGET_PROPS, count, note: '当前条目' } },
        { date: new Date(now + SIX_MINUTES_MS), props: { ...BASE_WIDGET_PROPS, count: count + 1, note: '6 分钟后自动换条' } },
      ]);
      return `已排程 2 条时间线（立即 / +6 分钟，满足 HarmonyOS 5 分钟刷新下限）；若桌面已加卡，6 分钟后目检换条`;
    });
  }

  function triggerReloadAll() {
    runGuard(() => {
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
          未在 app.json 启用 expo-widgets 插件并添加桌面卡片时，卡片注册表为 0 条属于正常状态；推送与重载均保持安全 no-op 不崩溃。
        </Note>
        <ActionRow>
          <ActionButton label={spec.action} onPress={refreshRegistry} />
          <ActionButton label="推送测试快照" tone="secondary" onPress={pushSnapshot} />
          <ActionButton label="排程 6 分钟换条" tone="secondary" onPress={pushSixMinuteTimeline} />
          <ActionButton label="全量重载" tone="secondary" onPress={triggerReloadAll} />
        </ActionRow>
        <DataRow label="已登记卡片数" value={formCount === null ? '尚未读取' : String(formCount)} />
        <DataRow label="当前计数快照" value={String(count)} />
        <DataRow label="卡片明细" value={recordsSummary} />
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
