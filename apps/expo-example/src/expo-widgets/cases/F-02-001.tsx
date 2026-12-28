import { Platform } from 'react-native';
import { SAMPLE_WIDGET_NAME, sampleCounterWidget } from '../SampleCounterWidget';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  assertCondition,
  assertWidgetsRuntimeReady,
  readHarmonyTimeline,
} from '../helpers';

export async function execute(): Promise<string> {
  assertWidgetsRuntimeReady();

  sampleCounterWidget.updateSnapshot(BASE_WIDGET_PROPS);
  const timeline = await sampleCounterWidget.getTimeline();
  assertCondition(
    timeline.length === 1 && timeline[0]?.props.count === 1 && timeline[0]?.props.note === '初始快照',
    `updateSnapshot 后时间线读回不符合预期：${JSON.stringify(timeline)}`
  );

  if (String(Platform.OS) === 'harmony') {
    const rendered = readHarmonyTimeline(SAMPLE_WIDGET_NAME)[0];
    const display = rendered?.display;
    assertCondition(Boolean(display), '时间线条目缺少鸿蒙渲染结果 display。');
    const targets = (display?.buttons ?? []).map((button) => button.target);
    assertCondition(targets.length === 3, `预期 3 个 Button 节点，实际 ${String(targets.length)} 个。`);
    assertCondition(
      targets[0] === 'inc' && targets[1] === 'noop',
      `显式 target 未保留：${String(targets[0])} / ${String(targets[1])}`
    );
    assertCondition(
      targets[2] === '__expo_widgets_target_0',
      `未命名按钮预期自动编号为 __expo_widgets_target_0，实际 ${String(targets[2])}。`
    );
    const joinedText = `${display?.title ?? ''} ${display?.subtitle ?? ''}`;
    assertCondition(
      joinedText.includes('计数 1') && joinedText.includes('初始快照'),
      `渲染结果文字未包含预期 props 内容（实际：${joinedText}）。`
    );
    return `快照落库 1 条；渲染标题「${display?.title ?? ''}」，3 个按钮：${targets.join(' / ')}`;
  }

  return '公开 updateSnapshot / getTimeline 快照落库与读回校验通过（1 条）';
}

export default function WidgetsJsxRenderCase() {
  return <WidgetsCase spec={widgetsCases['F-02-001']} execute={execute} />;
}
