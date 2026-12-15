import * as Font from 'expo-font';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { assertFontState, bundledFamily, fontSource } from '../fixtures';

async function execute() {
  const first = 'ExpoExampleMapFirst';
  const second = 'ExpoExampleMapSecond';
  await Font.loadAsync({ [first]: fontSource, [second]: { uri: fontSource } });
  assertFontState(first, true);
  assertFontState(second, true);
  await Font.unloadAsync(first);
  assertFontState(first, false);
  assertFontState(second, true);
  assertFontState(bundledFamily, true);
  await Font.unloadAsync(second);
  assertFontState(second, false);
  return '映射内的两种资源形式均加载成功，逐个注销后的查询结果正确。';
}

export default function FontUnloadCase() {
  return <FontCase spec={fontCases['F-01-003']} execute={execute} />;
}
