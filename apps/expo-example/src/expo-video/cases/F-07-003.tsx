import * as API from 'expo-video';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '无活跃 VideoPlayer 时调用 clearVideoCacheAsync 成功，清空后缓存占用为 0 字节。';

export default function ClearVideoCacheCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = API.getCurrentVideoCacheSize();
    let note = '';
    try {
      await API.clearVideoCacheAsync();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/ERR_VIDEO_CACHE_IN_USE|Release all VideoPlayer|active players/i.test(message)) {
        throw new CaseConditionError(
          '当前仍有未释放的 VideoPlayer 实例，请先退出其他视频播放用例后再执行清空缓存。'
        );
      }
      if (
        Platform.OS === 'ios' &&
        /NSCocoaErrorDomain|doesn.?t exist|no such file|Code=(4|260)\b|不存在|未能打开文件/i.test(message) &&
        API.getCurrentVideoCacheSize() === 0
      ) {
        note = `\n说明：iOS 上游在缓存目录尚未创建或并发删除 sidecar 时抛出 ${message}，当前缓存已为 0 字节。`;
      } else {
        throw error;
      }
    }
    const after = API.getCurrentVideoCacheSize();
    assertResult(after === 0, `清空后缓存仍占用 ${after} 字节。`);
    return `1. 清空前缓存大小：${before} 字节\n2. clearVideoCacheAsync() 调用完成\n3. 清空后缓存大小：${after} 字节${note}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已安装 Expo Video 原生模块，且当前没有活跃的 VideoPlayer 实例。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「clearVideoCacheAsync」，程序记录当前缓存大小并调用清空接口。
          </Text>
          <Text style={styles.specText}>2. 在 Result 中核对清空前后的缓存字节数。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="clearVideoCacheAsync">
        <ActionButton
          label="clearVideoCacheAsync"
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

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
