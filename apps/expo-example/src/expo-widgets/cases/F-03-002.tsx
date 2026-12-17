import { createWidget, type WidgetTimelineEntry } from 'expo-widgets';
import { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { widgetsSpecStyles } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  JSON_TREE_LAYOUT,
  PERSIST_TIMELINE_BASE,
  PERSIST_TIMELINE_ENTRIES,
  TIMELINE_WIDGET_NAME,
  assertCondition,
  assertWidgetsRuntimeReady,
  deepEqual,
} from '../helpers';

type TimelineStageProps = {
  stage: string;
  seq: number;
};

function createPersistWidget() {
  return createWidget<TimelineStageProps>(TIMELINE_WIDGET_NAME, JSON_TREE_LAYOUT as never);
}

function assertMatchesBaseline(timeline: WidgetTimelineEntry<TimelineStageProps>[], phaseLabel: string): void {
  assertCondition(
    timeline.length === PERSIST_TIMELINE_ENTRIES.length,
    `${phaseLabel}：预期 ${String(PERSIST_TIMELINE_ENTRIES.length)} 条时间线，实际 ${String(timeline.length)} 条。`
  );
  for (let index = 0; index < PERSIST_TIMELINE_ENTRIES.length; index += 1) {
    const expected = PERSIST_TIMELINE_ENTRIES[index];
    const actual = timeline[index];
    assertCondition(expected !== undefined && actual !== undefined, `${phaseLabel}：第 ${String(index)} 条为空。`);
    assertCondition(
      actual.date.getTime() === expected.date.getTime(),
      `${phaseLabel}：第 ${String(index)} 条时间戳为 ${String(actual.date.getTime())}，预期 ${String(expected.date.getTime())}。`
    );
    assertCondition(
      deepEqual(actual.props, expected.props),
      `${phaseLabel}：第 ${String(index)} 条 props 不一致：${JSON.stringify(actual.props)}`
    );
  }
}

export default function WidgetsTimelinePersistenceCase() {
  const spec = widgetsCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [lastCount, setLastCount] = useState<string>('尚未读取');

  function runWithPlatformGuard(action: () => Promise<string>) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 桌面组件时间线持久化。');
      }
      assertWidgetsRuntimeReady();
      return action();
    });
  }

  function writeAndVerify() {
    runWithPlatformGuard(async () => {
      const widget = createPersistWidget();
      widget.updateTimeline(
        PERSIST_TIMELINE_ENTRIES.map(item => ({
          date: new Date(item.date.getTime()),
          props: { ...item.props },
        }))
      );
      const timeline = await widget.getTimeline();
      assertMatchesBaseline(timeline, '写入后立即读回');
      setLastCount(`${String(timeline.length)} 条（基线 ${String(PERSIST_TIMELINE_BASE)}）`);
      return `已写入 3 条固定基线时间线（-1m / 0m / +6m）并读回一致；可强杀应用重进后点击「仅读回持久化时间线」复核跨重启持久化`;
    });
  }

  function readOnlyVerify() {
    runWithPlatformGuard(async () => {
      const widget = createPersistWidget();
      const timeline = await widget.getTimeline();
      if (timeline.length === 0) {
        setLastCount('0 条');
        throw new CaseConditionError('当前影子存储为空，请先点击「写入并验证时间线」后再执行读回校验。');
      }
      assertMatchesBaseline(timeline, '持久化读回');
      setLastCount(`${String(timeline.length)} 条（持久化命中）`);
      return `成功从 expo_widgets_storage 读回 3 条持久化基线时间线（${TIMELINE_WIDGET_NAME}），时间戳与 props 完全一致`;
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
          时间线持久化在 ArkData preferences（expo_widgets_storage）中，使用固定时间戳基线便于强杀进程重启后直接核对读回。
        </Note>
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={writeAndVerify}
          />
          <ActionButton
            label="仅读回持久化时间线"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={readOnlyVerify}
          />
        </ActionRow>
        <DataRow label="Widget 标识" value={TIMELINE_WIDGET_NAME} />
        <DataRow label="最近读回状态" value={lastCount} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}
