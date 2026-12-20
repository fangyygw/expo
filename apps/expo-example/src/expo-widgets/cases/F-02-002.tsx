import * as widgetRuntime from 'expo-widgets/build/widgetRuntime';
import type { WidgetNode } from 'expo-widgets/build/widgetRuntime';
import { Directory, File } from 'expo-file-system';
import * as Widgets from 'expo-widgets';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import {
  SAMPLE_WIDGET_NAME,
  sampleCounterWidget,
  sampleCounterWidgetSource,
  type SampleWidgetProps,
} from '../SampleCounterWidget';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  SAMPLE_LOGO_PNG_BASE64,
  assertCondition,
  assertWidgetsRuntimeReady,
  findNodesByType,
  getSampleRenderFunction,
  renderSampleTree,
} from '../helpers';

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function execute(): Promise<string> {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError('此用例验证 HarmonyOS widgetRuntime 变体预渲染与沙箱图片注入，仅适用于 HarmonyOS。');
  }
  assertWidgetsRuntimeReady();

  const variants = widgetRuntime.renderVariants(
    getSampleRenderFunction(),
    SAMPLE_WIDGET_NAME,
    BASE_WIDGET_PROPS,
    Date.now(),
    sampleCounterWidgetSource
  );

  const smallLight = JSON.stringify(variants.systemSmall?.light);
  const mediumLight = JSON.stringify(variants.systemMedium?.light);
  const mediumDark = JSON.stringify(variants.systemMedium?.dark);

  assertCondition(Boolean(smallLight) && Boolean(mediumLight) && Boolean(mediumDark), '预渲染变体树缺失。');
  assertCondition(smallLight !== mediumLight, 'systemSmall 与 systemMedium 渲染结果应不同。');
  assertCondition(mediumLight !== mediumDark, 'light 与 dark 深浅色渲染结果应不同。');

  const dir = new Directory(Widgets.widgetsDirectory);
  if (!dir.exists) {
    dir.create({ intermediates: true });
  }
  const logoFile = new File(dir, 'example-widget-logo.png');
  if (!logoFile.exists) {
    logoFile.create({ intermediates: true });
  }
  logoFile.write(decodeBase64ToBytes(SAMPLE_LOGO_PNG_BASE64));

  const logoUri = logoFile.uri.startsWith('file://') ? logoFile.uri : `file://${logoFile.uri}`;
  const propsWithImage: SampleWidgetProps = {
    ...BASE_WIDGET_PROPS,
    note: '带沙箱图片',
    logoPath: logoUri,
  };

  try {
    const imageTree = renderSampleTree(propsWithImage, 'systemMedium', 'light');
    const images: WidgetNode[] = [];
    findNodesByType(imageTree, 'ImageView', images);
    assertCondition(
      images.length === 1 && images[0]?.props.uiImage === logoUri,
      `预期 1 个 ImageView 且 uiImage=${logoUri}，实际 ${String(images.length)} 个（${String(images[0]?.props.uiImage)}）。`
    );

    sampleCounterWidget.updateSnapshot(propsWithImage);
    const timeline = await sampleCounterWidget.getTimeline();
    assertCondition(
      timeline.length === 1 && timeline[0]?.props.logoPath === logoUri,
      '时间线未保存图片 URI。'
    );
  } finally {
    sampleCounterWidget.updateSnapshot(BASE_WIDGET_PROPS);
    try {
      if (logoFile.exists) {
        logoFile.delete();
      }
    } catch {
      // Ignore cleanup errors for temporary test logo file.
    }
  }

  return `2×2 尺寸/深浅色变体树均有差异；沙箱 PNG 已写入 ${logoUri} 并成功注入 ImageView 与时间线`;
}

export default function WidgetsVariantsAndImageCase() {
  return <WidgetsCase spec={widgetsCases['F-02-002']} execute={execute} />;
}
