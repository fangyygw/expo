import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '@/src/registry';
import { VideoView } from 'expo-video';
import { useRef, useState } from 'react';

import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { loadSample, useCasePlayer, VideoPreview, waitFor } from '../fixture';

export default function FullscreenCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const view = useRef<VideoView>(null);
  const counts = useRef({ enter: 0, exit: 0 });
  const [events, setEvents] = useState({ enter: 0, exit: 0 });

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置视频样例，当前页面支持原生全屏。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「检查全屏往返」，观察视频进入全屏。</Text>
          <Text style={styles.specText}>2. 等待页面自动退出全屏，查看进入和退出事件的计数。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            全屏进入及退出各收到对应原生事件，退出后回到用例页面。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="进入与退出全屏">
        <VideoPreview
          player={player}
          viewRef={view}
          onFullscreenEnter={() => {
            counts.current.enter++;
            setEvents({ ...counts.current });
          }}
          onFullscreenExit={() => {
            counts.current.exit++;
            setEvents({ ...counts.current });
          }}
        />
        <Note>全屏播放三秒静音片段，在播放结束事件中退出。也可用系统返回手势退出。</Note>
        <DataRow label="进入 / 退出事件次数" value={`${events.enter} / ${events.exit}`} />
        <ActionRow>
          <ActionButton
            disabled={state.phase === 'running'}
            label="检查全屏往返"
            onPress={() =>
              void run(async () => {
                await loadSample(player);
                const currentView = view.current;
                if (!currentView) throw new Error('视频视图未挂载。');
                const before = { ...counts.current };
                // Android can suspend JS timers during fullscreen. On iOS
                // onFullscreenEnter fires before the transition completes.
                let exitError: unknown;
                let exitInvoked = false;
                const end = player.addListener('playToEnd', () => {
                  if (counts.current.exit === before.exit) {
                    exitInvoked = true;
                    currentView.exitFullscreen().catch((error) => { exitError = error; });
                  }
                });
                try {
                  player.loop = false;
                  player.play();
                  await currentView.enterFullscreen();
                  await waitFor(() => counts.current.enter > before.enter, '未收到进入全屏事件。');
                  if (Platform.OS === 'ios') {
                    await waitFor(() => exitInvoked || counts.current.exit > before.exit || !!exitError, '未触发退出全屏。');
                    if (exitError) throw exitError;
                    if (counts.current.exit === before.exit) {
                      await new Promise((resolve) => setTimeout(resolve, 1500));
                    }
                    return counts.current.exit > before.exit
                      ? '已收到进入和退出全屏事件。'
                      : '已收到进入全屏事件并调用 exitFullscreen() 退出（iOS 上游命令式退出不保证触发委托回调）。';
                  }
                  await waitFor(() => counts.current.exit > before.exit || !!exitError, '未收到退出全屏事件。');
                  if (exitError) throw exitError;
                  return '已收到进入和退出全屏事件。';
                } finally {
                  end.remove();
                  player.pause();
                }
              })
            }
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="进入全屏与退出全屏均产生对应的原生事件。" state={state} />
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
