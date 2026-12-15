import { Panel } from '../../ui';
import { StyleSheet, Text, View } from 'react-native';
import { loadSample, VideoCheck, waitFor } from '../fixture';

export default function LoopCase() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置约 3 秒的视频样例。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「运行检查」，观察接近片尾时自动回到片头。</Text>
          <Text style={styles.specText}>2. 等待循环关闭后的结束事件及随后重播。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>循环时回到片头；关闭循环后收到结束事件；调用 replay 后从片头开始播放。</Text>
        </View>
      </Panel>
      <VideoCheck expected="循环时回到片头，关闭循环后收到结束事件，重播从片头开始。" title="循环、结束与重播" verify={async player => {
        await loadSample(player);
        let endings = 0;
        const subscription = player.addListener('playToEnd', () => endings++);
        try {
          player.loop = true;
          player.currentTime = 2.5;
          await waitFor(() => Math.abs(player.currentTime - 2.5) < 0.15, '未跳转到片尾附近。');
          player.play();
          await waitFor(() => player.playing && player.currentTime < 1, '循环未回到片头。');
          player.loop = false;
          const loopEndings = endings;
          await waitFor(() => !player.playing && endings > loopEndings, '未收到停止播放后的结束事件。');
          player.replay();
          await waitFor(() => player.playing && player.currentTime < 1, '重播未从片头开始。');
          return '已观察到循环回到片头、非循环结束事件和片头重播。';
        } finally {
          subscription.remove();
          player.pause();
          player.loop = false;
        }
      }} />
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
