import { Platform, Text } from 'react-native';
import * as API from 'expo-video';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '无活跃 VideoPlayer 时设置视频缓存上限（256 MB）并恢复默认（1 GB）成功，缓存占用字节数合法。';
const MB = 1024 * 1024;
const CACHE_IN_USE_RE =
  /ERR_VIDEO_CACHE_IN_USE|Release all VideoPlayer|active players|Cannot clear cache/i;

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function applyCacheSize(bytes: number) {
    try {
      await API.setVideoCacheSizeAsync(bytes);
      return;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!CACHE_IN_USE_RE.test(msg)) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
    try {
      await API.setVideoCacheSizeAsync(bytes);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (CACHE_IN_USE_RE.test(msg)) {
        throw new CaseConditionError(
          '当前仍有未释放的 VideoPlayer 实例，请先退出其他视频播放用例后再设置缓存上限。'
        );
      }
      throw error;
    }
  }

  async function verify() {
    const before = API.getCurrentVideoCacheSize();
    assertResult(Number.isSafeInteger(before) && before >= 0, '初始缓存占用不是非负整数。');

    await applyCacheSize(256 * MB);
    await applyCacheSize(1024 * MB);

    const lines = [
      `1. 初始缓存占用：${before} 字节`,
      '2. setVideoCacheSizeAsync(256 MB) 设置成功',
      '3. setVideoCacheSizeAsync(1 GB) 恢复默认上限成功',
    ];

    if (String(Platform.OS) === 'harmony') {
      for (const size of [-1, 0.5]) {
        try {
          await API.setVideoCacheSizeAsync(size);
        } catch (error) {
          if (error instanceof RangeError) continue;
          throw error;
        }
        throw new Error('接受了非法参数 ' + size);
      }
      lines.push('4. 当前缓存占用：' + API.getCurrentVideoCacheSize() + ' 字节');
      lines.push('5. HarmonyOS 参数边界校验：-1 与 0.5 均返回 RangeError');
    } else {
      const after = API.getCurrentVideoCacheSize();
      assertResult(Number.isSafeInteger(after) && after >= 0, '设置后缓存占用不是非负整数。');
      lines.push(`4. 当前缓存占用：${after} 字节`);
      return lines.join('\n');
    }

    const after = API.getCurrentVideoCacheSize();
    assertResult(Number.isSafeInteger(after) && after >= 0, '设置后缓存占用不是非负整数。');
    return lines.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>当前无活跃 VideoPlayer 实例（未打开其他视频播放用例）。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          1. 点击「setVideoCacheSizeAsync」，页面将缓存上限设为 256 MB 后再恢复为默认 1 GB。
        </Text>
        <Text>
          2. HarmonyOS 端会额外校验负数（-1）与小数（0.5）返回 RangeError，三端均检查缓存占用字节数合法。
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="setVideoCacheSizeAsync">
        <ActionButton
          label="setVideoCacheSizeAsync"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
