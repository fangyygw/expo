import * as Font from 'expo-font';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { expectFontError } from '../fixtures';

export async function execute() {
  const codes = await Promise.all([
    expectFontError(() => Font.renderToImageAsync(''), 'ERR_FONT_RENDER_EMPTY'),
    expectFontError(() => Font.renderToImageAsync('Expo', { size: 0 }), 'ERR_FONT_RENDER_OPTIONS'),
    expectFontError(() => Font.renderToImageAsync('Expo', { lineHeight: -1 }), 'ERR_FONT_RENDER_OPTIONS'),
    expectFontError(() => Font.renderToImageAsync('x'.repeat(100_001)), 'ERR_FONT_RENDER_TOO_LARGE'),
  ]);
  return codes.join('、');
}

export default function FontRenderErrorCase() {
  return <FontCase spec={fontCases['F-03-002']} execute={execute} />;
}
