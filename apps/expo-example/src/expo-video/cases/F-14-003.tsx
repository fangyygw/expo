import * as API from 'expo-video';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '无活跃 VideoPlayer 时调用 clearVideoCacheAsync 成功，清空后缓存占用为 0 字节。';

export default function ClearVideoCacheCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const before = API.getCurrentVideoCacheSize();
    try {
      await API.clearVideoCacheAsync();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/ERR_VIDEO_CACHE_IN_USE|Release all VideoPlayer|active players/i.test(message)) {
        throw new CaseConditionError(
          '当前仍有未释放的 VideoPlayer 实例，请先退出其他视频播放用例后再执行清空缓存。'
        );
      }
      throw error;
    }
    const after = API.getCurrentVideoCacheSize();
    assertResult(after === 0, `清空后缓存仍占用 ${after} 字节。`);
    return `1. 清空前缓存大小：${before} 字节\n2. clearVideoCacheAsync() 调用完成\n3. 清空后缓存大小：${after} 字节`;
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
