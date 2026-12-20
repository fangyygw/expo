import * as API from 'expo-font';
import { Platform } from 'react-native';
import { assertResult } from '../../validation/publicTypes';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { fontSource } from '../fixtures';

export async function execute() {
  const supportsUnload = String(Platform.OS) === 'harmony' || Platform.OS === 'web';
  const family = 'ExpoExampleIsLoaded' + Date.now();
  const initial = API.isLoaded(family);
  await API.loadAsync(family, fontSource);
  let loaded: boolean;
  try {
    loaded = API.isLoaded(family);
  } finally {
    if (supportsUnload) {
      await API.unloadAsync(family);
    }
  }
  if (supportsUnload) {
    const removed = API.isLoaded(family);
    assertResult(!initial && loaded && !removed, '字体注册状态不符合预期。');
    return [initial, loaded, removed].join(' → ');
  }
  assertResult(!initial && loaded, '字体注册状态不符合预期。');
  return `${String(initial)} → ${String(loaded)}（当前平台不支持 unloadAsync）`;
}

export default function TestCase() {
  return <FontCase spec={fontCases['F-04-001']} execute={execute} />;
}
