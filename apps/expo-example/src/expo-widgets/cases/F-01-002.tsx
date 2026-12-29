import { createWidget } from 'expo-widgets';
import { Platform } from 'react-native';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  JSON_TREE_LAYOUT,
  assertCondition,
  assertWidgetsRuntimeReady,
  deepEqual,
  readHarmonyTimeline,
} from '../helpers';

function expectTypeError(label: string, invoke: () => void): void {
  try {
    invoke();
  } catch (error) {
    assertCondition(
      error instanceof TypeError,
      `${label}：预期抛出 TypeError，实际 ${error instanceof Error ? error.name : String(error)}。`
    );
    return;
  }
  throw new Error(`${label}：预期抛出 TypeError，但未抛出异常。`);
}

export async function execute(): Promise<string> {
  assertWidgetsRuntimeReady();

  if (String(Platform.OS) === 'harmony') {
    expectTypeError('空名称', () => {
      createWidget('', JSON_TREE_LAYOUT as never);
    });
    expectTypeError('非法布局参数（数字）', () => {
      createWidget('example-invalid-layout', 123 as never);
    });
  }

  const treeWidget = createWidget<{ label: string }>('example-json-tree', JSON_TREE_LAYOUT as never);
  treeWidget.updateSnapshot({ label: 'v1-json-ok' });
  treeWidget.reload();

  const timeline = await treeWidget.getTimeline();
  assertCondition(timeline.length === 1, `JSON 树卡片快照后应恰 1 条，实际 ${String(timeline.length)} 条。`);
  assertCondition(
    deepEqual(timeline[0]?.props, { label: 'v1-json-ok' }),
    `JSON 树卡片 props 不一致：${JSON.stringify(timeline[0]?.props)}`
  );
  if (String(Platform.OS) === 'harmony') {
    const rendered = readHarmonyTimeline('example-json-tree')[0];
    assertCondition(
      Boolean(rendered?.display?.title?.includes('v1-json-ok')),
      `JSON 树模板渲染结果缺少插值内容：${JSON.stringify(rendered?.display)}`
    );
  }

  return String(Platform.OS) === 'harmony'
    ? '空名称与非法布局均正确抛出 TypeError；JSON 树 createWidget / updateSnapshot / reload / getTimeline 全链路通过'
    : 'JSON 树 createWidget / updateSnapshot / reload / getTimeline 全链路通过';
}

export default function WidgetsValidationAndJsonTreeCase() {
  return <WidgetsCase spec={widgetsCases['F-01-002']} execute={execute} />;
}
