import * as Font from 'expo-font';
import { Platform } from 'react-native';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, expectFontError, fontSource } from '../fixtures';

export async function execute() {
  const family = 'ExpoExampleRejected';
  const checks: Promise<string>[] = [
    expectFontError(() => Font.loadAsync({ [family]: fontSource }, fontSource), 'ERR_FONT_API'),
    expectFontError(() => Font.loadAsync(family), 'ERR_FONT_SOURCE'),
  ];
  if (String(Platform.OS) === 'harmony') {
    checks.push(expectFontError(() => Font.loadAsync('', fontSource), 'ERR_FONT_FAMILY'));
  }
  const codes = await Promise.all(checks);
  assertFontState(family, false);
  if (String(Platform.OS) === 'harmony') {
    assertFontState('', false);
  }
  return codes.join('、');
}

export default function FontArgumentCase() {
  return <FontCase spec={fontCases['F-02-001']} execute={execute} />;
}
