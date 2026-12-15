import * as Font from 'expo-font';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, expectFontError, fontSource } from '../fixtures';

export async function execute() {
  const family = 'ExpoExampleRejected';
  const codes = await Promise.all([
    expectFontError(() => Font.loadAsync({ [family]: fontSource }, fontSource), 'ERR_FONT_API'),
    expectFontError(() => Font.loadAsync(family), 'ERR_FONT_SOURCE'),
    expectFontError(() => Font.loadAsync('', fontSource), 'ERR_FONT_FAMILY'),
  ]);
  assertFontState(family, false);
  assertFontState('', false);
  return codes.join('、');
}

export default function FontArgumentCase() {
  return <FontCase spec={fontCases['F-02-001']} execute={execute} />;
}
