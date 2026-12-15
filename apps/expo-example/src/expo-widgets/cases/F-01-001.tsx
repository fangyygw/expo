import * as Widgets from 'expo-widgets';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import { assertCondition, assertWidgetsRuntimeReady } from '../helpers';

const EXPECTED_JS_EXPORTS = [
  'LiveActivity',
  'LiveActivityFactory',
  'Widget',
  'addPushToStartTokenListener',
  'addUserInteractionListener',
  'after',
  'createLiveActivity',
  'createWidget',
  'widgetsDirectory',
] as const;

export function execute(): string {
  const nativeModule = assertWidgetsRuntimeReady();
  const mod = Widgets as unknown as Record<string, unknown>;

  for (const name of EXPECTED_JS_EXPORTS) {
    assertCondition(name in mod, `JS 层缺少导出项 Widgets.${name}。`);
  }

  assertCondition(
    Widgets.widgetsDirectory.startsWith('file://') && Widgets.widgetsDirectory.endsWith('/expo-widgets'),
    `widgetsDirectory=${Widgets.widgetsDirectory}，预期为 file:// 开头的 expo-widgets 沙箱子目录。`
  );

  const nativeChecks = [
    ['Widget', nativeModule.Widget],
    ['LiveActivityFactory', nativeModule.LiveActivityFactory],
    ['reloadAllWidgets', nativeModule.reloadAllWidgets],
    ['takePendingInteractions', nativeModule.takePendingInteractions],
    ['debugFormIdsCount', nativeModule.debugFormIdsCount],
    ['debugFormRecords', nativeModule.debugFormRecords],
    ['simulateUserInteraction', nativeModule.simulateUserInteraction],
    ['simulatePushToStartToken', nativeModule.simulatePushToStartToken],
  ] as const;

  for (const [name, value] of nativeChecks) {
    assertCondition(value !== undefined && value !== null, `原生模块 ExpoWidgets.${name} 缺失。`);
  }

  return `JS 导出 ${String(EXPECTED_JS_EXPORTS.length)} 项、原生导出 ${String(nativeChecks.length)} 项全部就绪；widgetsDirectory=${Widgets.widgetsDirectory}`;
}

export default function WidgetsModuleExportCase() {
  return <WidgetsCase spec={widgetsCases['F-01-001']} execute={execute} />;
}
