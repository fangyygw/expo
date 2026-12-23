import { isPictureInPictureSupported, VideoView } from 'expo-video';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { loadSample, useCasePlayer, VideoPreview, waitFor } from '../fixture';

const expected =
  '支持画中画的设备点击启动后进入画中画并触发 onPictureInPictureStart，停止后退出画中画并触发 onPictureInPictureStop；不支持的设备显示「条件不满足」。';

export default function PictureInPictureCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const view = useRef<VideoView>(null);
  const starts = useRef(0);
  const stops = useRef(0);
  const [events, setEvents] = useState({ start: 0, stop: 0 });

  async function verifyRoundTrip() {
    if (!isPictureInPictureSupported()) {
      throw new CaseConditionError('当前设备不支持画中画（isPictureInPictureSupported() = false）。');
    }
    const logs: string[] = ['1. isPictureInPictureSupported() = true'];
    await loadSample(player);
    player.loop = true;
    player.play();
    await waitFor(() => player.playing, '等待视频开始播放超时。');
    logs.push('2. 内置视频已开始静音播放');

    const currentView = view.current;
    if (!currentView) throw new Error('视频视图未挂载。');

    try {
      const previousStarts = starts.current;
      const previousStops = stops.current;
      await currentView.startPictureInPicture();
      await waitFor(() => starts.current > previousStarts, '未收到 onPictureInPictureStart 事件。');
      logs.push('3. 已进入画中画并收到 onPictureInPictureStart');

      // Android's native stopPictureInPicture throws MethodUnsupportedException.
      // Its system window supplies the return-to-app action.
      if (Platform.OS !== 'android' && stops.current === previousStops) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (stops.current === previousStops) await currentView.stopPictureInPicture();
      }
      await waitFor(() => stops.current > previousStops, '未收到 onPictureInPictureStop 事件。');
      logs.push('4. 已退出画中画并收到 onPictureInPictureStop');
      return logs.join('\n');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/ERR_VIDEO_PIP_UNAVAILABLE|unavailable/i.test(message)) {
        throw new CaseConditionError('当前设备或窗口状态暂不支持画中画：' + message);
      }
      throw error;
    } finally {
      player.pause();
      player.loop = false;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            设备支持系统画中画（PiP）功能，应用内置视频样例，视频视图已启用 allowsPictureInPicture。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「检查画中画往返」，程序自动加载并播放视频，依次调用 startPictureInPicture 与
            stopPictureInPicture。
          </Text>
          <Text style={styles.specText}>
            2. 观察画中画小窗出现与关闭，并在 Result 中核对启动/退出事件日志。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="画中画启动与停止">
        <VideoPreview
          player={player}
          viewRef={view}
          allowsPictureInPicture
          onPictureInPictureStart={() => {
            starts.current++;
            setEvents((value) => ({ ...value, start: value.start + 1 }));
          }}
          onPictureInPictureStop={() => {
            stops.current++;
            setEvents((value) => ({ ...value, stop: value.stop + 1 }));
          }}
        />
        <Note>{Platform.OS === 'android'
          ? '进入画中画后，点按系统小窗并选择返回应用。程序将核对进入与退出事件。'
          : '如设备系统关闭了应用画中画权限，请在系统设置中开启后重试。'}</Note>
        <DataRow label="启动 / 停止事件次数" value={`${events.start} / ${events.stop}`} />
        <ActionRow>
          <ActionButton
            disabled={state.phase === 'running'}
            label="检查画中画往返"
            onPress={() => void run(verifyRoundTrip)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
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
