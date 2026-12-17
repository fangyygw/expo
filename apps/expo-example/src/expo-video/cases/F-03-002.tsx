import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '@/src/registry';
import { VideoView } from 'expo-video';
import { useRef, useState } from 'react';

import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { loadSample, useCasePlayer, VideoPreview, waitFor } from '../fixture';

export default function FullscreenCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const view = useRef<VideoView>(null);
  const fullscreen = useRef(false);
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
            fullscreen.current = true;
            setEvents((value) => ({ ...value, enter: value.enter + 1 }));
          }}
          onFullscreenExit={() => {
            fullscreen.current = false;
            setEvents((value) => ({ ...value, exit: value.exit + 1 }));
          }}
        />
        <Note>进入全屏后会等待原生事件，再自动调用退出。也可用系统返回手势退出。</Note>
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
                await currentView.enterFullscreen();
                await waitFor(() => fullscreen.current, '未收到进入全屏事件。');
                await currentView.exitFullscreen();
                await waitFor(() => !fullscreen.current, '未收到退出全屏事件。');
                return '已收到进入和退出全屏事件。';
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
