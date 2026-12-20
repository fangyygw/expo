import { sampleCounterWidget, type SampleWidgetProps } from '../SampleCounterWidget';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  assertCondition,
  assertWidgetsRuntimeReady,
  deepEqual,
} from '../helpers';

export async function execute(): Promise<string> {
  const nativeModule = assertWidgetsRuntimeReady();
  const now = Date.now();

  try {
    sampleCounterWidget.updateTimeline([
      { date: new Date(now - 60_000), props: { count: 10, note: '旧条目1', logoPath: '' } },
      { date: new Date(now + 6 * 60_000), props: { count: 11, note: '旧条目2', logoPath: '' } },
    ]);

    const multiTimeline = await sampleCounterWidget.getTimeline();
    assertCondition(multiTimeline.length === 2, `前置写入 2 条时间线，实际读回 ${String(multiTimeline.length)} 条。`);

    const snapshotProps: SampleWidgetProps = { count: 99, note: '快照覆盖验证', logoPath: '' };
    const beforeSnapshot = Date.now();
    sampleCounterWidget.updateSnapshot(snapshotProps);

    const afterSnapshot = await sampleCounterWidget.getTimeline();
    assertCondition(
      afterSnapshot.length === 1,
      `updateSnapshot 应整体替换为 1 条条目，实际 ${String(afterSnapshot.length)} 条。`
    );

    const entry = afterSnapshot[0];
    assertCondition(entry !== undefined, '快照条目为空。');
    const driftMs = Math.abs(entry.date.getTime() - beforeSnapshot);
    assertCondition(driftMs < 15_000, `快照时间戳偏移 ${String(driftMs)} ms 超过 15s 窗口。`);
    assertCondition(
      deepEqual(entry.props, snapshotProps),
      `快照 props 不匹配：${JSON.stringify(entry.props)}`
    );

    sampleCounterWidget.reload();
    assertCondition(typeof nativeModule.reloadAllWidgets === 'function', '原生模块缺少 reloadAllWidgets 方法。');
    nativeModule.reloadAllWidgets();

    return `多条时间线（2 条）经 updateSnapshot 替换为 1 条（时间戳偏移 ${String(driftMs)} ms），reload 与 reloadAllWidgets 执行无异常`;
  } finally {
    sampleCounterWidget.updateSnapshot(BASE_WIDGET_PROPS);
  }
}

export default function WidgetsSnapshotAndReloadCase() {
  return <WidgetsCase spec={widgetsCases['F-03-001']} execute={execute} />;
}
