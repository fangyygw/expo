import * as Font from 'expo-font';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { expectFontError } from '../fixtures';

type RenderResult = Awaited<ReturnType<typeof Font.renderToImageAsync>>;

async function expectAnyRejection(label: string, run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    const info = error as { code?: string; message?: string } | null;
    return `${label}=${info?.code ?? info?.message ?? String(error)}`;
  }
  throw new Error(`预期 ${label} 被拒绝，调用却成功。`);
}

async function expectRejectionOrValidFallbackPng(
  label: string,
  run: () => Promise<RenderResult>
) {
  let result: RenderResult | undefined;
  try {
    result = await run();
  } catch (error) {
    const info = error as { code?: string; message?: string } | null;
    return `${label}=${info?.code ?? info?.message ?? String(error)}`;
  }
  try {
    if (!result.uri.startsWith('file://') || !(result.width > 0) || !(result.height > 0)) {
      throw new Error(`预期 ${label} 被拒绝或返回合法 PNG，实际=${JSON.stringify(result)}`);
    }
    return `${label}=回退默认合法PNG(${Math.round(result.width)}x${Math.round(result.height)})`;
  } finally {
    if (result?.uri.startsWith('file://')) {
      try {
        const file = new File(result.uri);
        if (file.exists) file.delete();
      } catch {
        // Ignore cleanup failures for temporary render outputs.
      }
    }
  }
}

export async function execute() {
  if (String(Platform.OS) === 'harmony') {
    const codes = await Promise.all([
      expectFontError(() => Font.renderToImageAsync(''), 'ERR_FONT_RENDER_EMPTY'),
      expectFontError(() => Font.renderToImageAsync('Expo', { size: 0 }), 'ERR_FONT_RENDER_OPTIONS'),
      expectFontError(() => Font.renderToImageAsync('Expo', { lineHeight: -1 }), 'ERR_FONT_RENDER_OPTIONS'),
      expectFontError(() => Font.renderToImageAsync('x'.repeat(100_001)), 'ERR_FONT_RENDER_TOO_LARGE'),
    ]);
    return codes.join('、');
  }

  if (Platform.OS === 'ios') {
    const results = await Promise.all([
      expectAnyRejection('空文本', () => Font.renderToImageAsync('')),
      expectRejectionOrValidFallbackPng('size=0', () => Font.renderToImageAsync('Expo', { size: 0 })),
      expectRejectionOrValidFallbackPng('lineHeight=-1', () =>
        Font.renderToImageAsync('Expo', { lineHeight: -1 })
      ),
      expectRejectionOrValidFallbackPng('非法颜色', () =>
        Font.renderToImageAsync('Expo', { color: 'not-a-valid-color' })
      ),
    ]);
    return results.join('；');
  }

  const results = await Promise.all([
    expectAnyRejection('空文本', () => Font.renderToImageAsync('')),
    expectAnyRejection('size=0', () => Font.renderToImageAsync('Expo', { size: 0 })),
    expectAnyRejection('lineHeight=-1', () => Font.renderToImageAsync('Expo', { lineHeight: -1 })),
    expectRejectionOrValidFallbackPng('非法颜色', () =>
      Font.renderToImageAsync('Expo', { color: 'not-a-valid-color' })
    ),
  ]);
  return results.join('；');
}

export default function FontRenderErrorCase() {
  return <FontCase spec={fontCases['F-03-002']} execute={execute} />;
}
