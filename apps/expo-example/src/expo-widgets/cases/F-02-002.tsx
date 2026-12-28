import { Directory, File } from 'expo-file-system';
import * as Widgets from 'expo-widgets';
import { Platform } from 'react-native';
import { SAMPLE_WIDGET_NAME, sampleCounterWidget, type SampleWidgetProps } from '../SampleCounterWidget';
import { WidgetsCase } from '../WidgetsCase';
import { widgetsCases } from '../config';
import {
  BASE_WIDGET_PROPS,
  SAMPLE_LOGO_PNG_BASE64,
  assertCondition,
  assertWidgetsRuntimeReady,
  readHarmonyTimeline,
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
  assertWidgetsRuntimeReady();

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
    sampleCounterWidget.updateSnapshot(propsWithImage);
    const timeline = await sampleCounterWidget.getTimeline();
    assertCondition(
      timeline.length === 1 && timeline[0]?.props.logoPath === logoUri,
      '时间线未保存图片 URI。'
    );

    if (String(Platform.OS) === 'harmony') {
      const rendered = readHarmonyTimeline(SAMPLE_WIDGET_NAME)[0];
      const variants = rendered?.variants;
      const smallLight = JSON.stringify(variants?.['systemSmall-light']);
      const mediumLight = JSON.stringify(variants?.['systemMedium-light']);
      const mediumDark = JSON.stringify(variants?.['systemMedium-dark']);
      assertCondition(
        Boolean(smallLight) && Boolean(mediumLight) && Boolean(mediumDark),
        '时间线条目缺少预渲染变体。'
      );
      assertCondition(smallLight !== mediumLight, 'systemSmall 与 systemMedium 渲染结果应不同。');
      assertCondition(
        Object.keys(variants ?? {}).length === 6,
        `预期 6 个尺寸×深浅色变体，实际 ${String(Object.keys(variants ?? {}).length)} 个。`
      );
    }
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

  return String(Platform.OS) === 'harmony'
    ? `6 个尺寸×深浅色变体已生成且尺寸差异生效；沙箱 PNG 已写入 ${logoUri} 并随时间线落库`
    : `沙箱 PNG 已写入 ${logoUri} 并随公开 updateSnapshot / getTimeline 落库`;
}

export default function WidgetsVariantsAndImageCase() {
  return <WidgetsCase spec={widgetsCases['F-02-002']} execute={execute} />;
}
