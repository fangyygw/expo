import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { waitFor } from '../fixtures';

const expected = '页面播放状态和进度可读，系统媒体卡片显示对应标题，移除后卡片消失。';

export default function SessionCheck() {
  const player = useAudioPlayer(require('../../../assets/live-photo/video.mp4'), { downloadFirst: true });
  const status = useAudioPlayerStatus(player);
  const [title, setTitle] = useState('');
  const [changed, setChanged] = useState(false);
  const [finished, setFinished] = useState(false);
  const { state, run } = useCaseResult();
  const busy = state.phase === 'running';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text>真机系统控制中心支持媒体卡片。使用内置样例，播放器静音。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text>1. 点「启用控制并静音播放」，在系统控制中心查看标题 Expo 试听 A。</Text>
          <Text>2. 从系统卡片暂停、继续并尝试跳转。回到页面查看「播放状态」和「当前进度」。</Text>
          <Text>3. 点「切换元数据」，再查看系统卡片上的标题是否变为 Expo 试听 B。</Text>
          <Text>4. 点「停止并移除卡片」，再打开控制中心确认示例媒体卡片消失。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text>• 页面在启用后收到真实播放状态，进度回显可根据系统控制改变。</Text>
          <Text>• 需要人工核对操作系统绘制的标题和卡片显隐。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="切换媒体卡片与播放状态">
        <DataRow label="播放状态" value={status.playing ? '正在播放' : '暂停或尚未开始'} />
        <DataRow label="当前进度" value={status.currentTime.toFixed(1) + ' 秒'} />
        <DataRow label="预期标题" value={title || '未启用'} />
        <ActionButton
          label="启用控制并静音播放"
          disabled={busy || Boolean(title)}
          onPress={() =>
            void run(async () => {
              setChanged(false);
              setFinished(false);
              player.muted = true;
              player.loop = true;
              await waitFor(() => player.isLoaded, '加载内置音轨');
              player.setActiveForLockScreen(
                true,
                { title: 'Expo 试听 A', artist: 'SDK 57' },
                { showSeekForward: true, showSeekBackward: true }
              );
              setTitle('Expo 试听 A');
              player.play();
              await waitFor(() => player.playing, '开始播放');
              return '已启用媒体控制（playing=true），当前标题为 Expo 试听 A。';
            })
          }
        />
        <ActionButton
          label="切换元数据"
          disabled={busy || !title}
          onPress={() =>
            void run(() => {
              if (!player.playing && player.currentStatus.currentTime === 0)
                throw new Error('播放器没有回传播放进度，请先确认媒体卡片已开始播放。');
              const next = title === 'Expo 试听 A' ? 'Expo 试听 B' : 'Expo 试听 A';
              player.updateLockScreenMetadata({ title: next, artist: 'SDK 57' });
              setTitle(next);
              setChanged(true);
              return '已更新标题为 ' + next + '。';
            })
          }
        />
        <ActionButton
          label="停止并移除卡片"
          disabled={busy || !title}
          onPress={() =>
            void run(() => {
              player.pause();
              player.clearLockScreenControls();
              setTitle('');
              setFinished(true);
              return '已暂停并请求移除媒体卡片。';
            })
          }
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={changed && finished} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
});
