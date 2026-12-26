import type { WidgetNode } from 'expo-widgets/build/widgetRuntime';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { sampleCounterWidget } from '../SampleCounterWidget';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  assertCondition,
  assertWidgetsRuntimeReady,
  collectNodeTexts,
  collectNodeTypes,
  findNodesByType,
  renderSampleTree,
} from '../helpers';

const REQUIRED_NODE_TYPES = ['VStackView', 'HStackView', 'TextView', 'ProgressView', 'Button'] as const;

export async function execute(): Promise<string> {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError(`此用例验证 HarmonyOS widgetRuntime JSX 源码还原与快照链路，当前平台（${Platform.OS}）不适用。`);
  }
  assertWidgetsRuntimeReady();

  const tree = renderSampleTree(BASE_WIDGET_PROPS, 'systemMedium', 'light');
  const types: string[] = [];
  collectNodeTypes(tree, types);

  for (const requiredType of REQUIRED_NODE_TYPES) {
    assertCondition(
      types.includes(requiredType),
      `渲染树缺少节点类型 ${requiredType}（实际包含：${types.join(', ')}）。`
    );
  }

  const buttons: WidgetNode[] = [];
  findNodesByType(tree, 'Button', buttons);
  assertCondition(buttons.length === 3, `预期 3 个 Button 节点，实际 ${String(buttons.length)} 个。`);
  assertCondition(
    buttons[0]?.props.target === 'inc' && buttons[1]?.props.target === 'noop',
    `显式 target 未保留：${String(buttons[0]?.props.target)} / ${String(buttons[1]?.props.target)}`
  );
  assertCondition(
    buttons[2]?.props.target === '__expo_widgets_target_0',
    `未命名按钮预期自动编号为 __expo_widgets_target_0，实际 ${String(buttons[2]?.props.target)}。`
  );
  assertCondition(
    typeof buttons[0]?.props.onButtonPress === 'function',
    'inc 按钮的 onPress 应归一化为 onButtonPress 函数。'
  );

  const texts: string[] = [];
  collectNodeTexts(tree, texts);
  const joinedText = texts.join('');
  assertCondition(
    joinedText.includes('计数 1') && joinedText.includes('初始快照'),
    `渲染树文字未包含预期 props 内容（实际：${joinedText}）。`
  );

  sampleCounterWidget.updateSnapshot(BASE_WIDGET_PROPS);
  const timeline = await sampleCounterWidget.getTimeline();
  assertCondition(
    timeline.length === 1 && timeline[0]?.props.count === 1 && timeline[0]?.props.note === '初始快照',
    `updateSnapshot 后时间线读回不符合预期：${JSON.stringify(timeline)}`
  );

  return `JSX 源码串还原并渲染 ${String(types.length)} 个节点（3 个 Button：inc / noop / __expo_widgets_target_0），快照落库 1 条`;
}

export default function WidgetsJsxRenderCase() {
  return <WidgetsCase spec={widgetsCases['F-02-001']} execute={execute} />;
}
