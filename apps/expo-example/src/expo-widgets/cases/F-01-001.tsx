import * as Widgets from 'expo-widgets';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import { assertCondition, assertWidgetsRuntimeReady, getWidgetsNativeModule } from '../helpers';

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
  if (Platform.OS === 'android') {
    throw new CaseConditionError('expo-widgets 在 Android 平台为上游空桩（WidgetStub），Android 不支持该模块。');
  }
  const isHarmony = String(Platform.OS) === 'harmony';
  const nativeModule = isHarmony ? assertWidgetsRuntimeReady() : getWidgetsNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoWidgets 原生模块。');

  const mod = Widgets as unknown as Record<string, unknown>;

  for (const name of EXPECTED_JS_EXPORTS) {
    assertCondition(name in mod, `JS 层缺少导出项 Widgets.${name}。`);
  }

  if (isHarmony) {
    assertCondition(
      Widgets.widgetsDirectory.startsWith('file://') && Widgets.widgetsDirectory.endsWith('/expo-widgets'),
      `widgetsDirectory=${Widgets.widgetsDirectory}，预期为 file:// 开头的 expo-widgets 沙箱子目录。`
    );

    const nativeChecks: [string, unknown][] = [
      ['Widget', nativeModule.Widget],
      ['LiveActivityFactory', nativeModule.LiveActivityFactory],
      ['reloadAllWidgets', nativeModule.reloadAllWidgets],
      ['takePendingInteractions', nativeModule.takePendingInteractions],
    ];
    if (__DEV__ || process.env.EXPO_PUBLIC_WIDGET_TEST_HOOKS === '1') {
      nativeChecks.push(
        ['simulateUserInteraction', nativeModule.simulateUserInteraction],
        ['simulatePushToStartToken', nativeModule.simulatePushToStartToken]
      );
    }

    for (const [name, value] of nativeChecks) {
      assertCondition(value !== undefined && value !== null, `原生模块 ExpoWidgets.${name} 缺失。`);
    }

    return `JS 导出 ${String(EXPECTED_JS_EXPORTS.length)} 项、原生导出 ${String(nativeChecks.length)} 项全部就绪；widgetsDirectory=${Widgets.widgetsDirectory}`;
  }

  assertCondition(
    nativeModule.reloadAllWidgets !== undefined && nativeModule.reloadAllWidgets !== null,
    '原生模块 ExpoWidgets.reloadAllWidgets 缺失。'
  );
  return `JS 导出 ${String(EXPECTED_JS_EXPORTS.length)} 项与原生模块 ExpoWidgets.reloadAllWidgets 就绪；widgetsDirectory=${String(Widgets.widgetsDirectory)}`;
}

export default function WidgetsModuleExportCase() {
  return <WidgetsCase spec={widgetsCases['F-01-001']} execute={execute} />;
}
