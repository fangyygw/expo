import * as API from 'expo-font';
import { assertResult } from '../../validation/publicTypes';
import { FontCase } from '../FontCase';
import { fontCases } from '../config';
import { fontSource } from '../fixtures';

export async function execute() {
  const family = 'ExpoExampleIsLoading' + Date.now();
  const initial = API.isLoading(family);
  const pending = API.loadAsync(family, fontSource);
  const loading = API.isLoading(family);
  await pending;
  try {
    const finished = API.isLoading(family);
    assertResult(!initial && loading && !finished, '字体加载状态不符合预期。');
    return [initial, loading, finished].join(' → ');
  } finally {
    await API.unloadAsync(family).catch(() => {});
  }
}

export default function TestCase() {
  return <FontCase spec={fontCases['F-04-002']} execute={execute} />;
}
