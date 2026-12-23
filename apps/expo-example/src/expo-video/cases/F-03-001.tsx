import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '@/src/registry';
import type { VideoContentFit } from 'expo-video';
import { useEffect, useState } from 'react';

import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { loadSample, useCasePlayer, VideoPreview, waitFor } from '../fixture';

const FITS = ['contain', 'cover', 'fill'] as const;

export default function VideoLayoutCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const [fit, setFit] = useState<VideoContentFit>('contain');
  const [controls, setControls] = useState(true);
  const [frames, setFrames] = useState(0);
  const [loadGen, setLoadGen] = useState(0);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          player.loop = true;
          await loadSample(player);
          if (active) setLoadGen((g) => g + 1);
        } catch {
          // Ignore if route unmounts before initial preload completes.
        }
      })();
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [player]);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置视频样例，预览区可见。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「加载并播放」。</Text>
          <Text style={styles.specText}>
            2. 切换控制栏显隐，再分别点选 contain、cover 和 fill，对比缩放效果。
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            原生控制栏随设置显隐。contain 保持完整画面，cover 等比填满并裁剪，fill
            拉伸填满。画面待人工审核。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="控制栏与画面适配">
        <VideoPreview
          videoKey={Platform.OS === 'ios' ? `ios-controls-${loadGen}-${controls ? 'on' : 'off'}` : undefined}
          player={player}
          contentFit={fit}
          nativeControls={controls}
          onFirstFrameRender={() => setFrames((count) => count + 1)}
        />
        <Note>播放后切换画面适配和控制栏，观察黑边、裁剪、拉伸及控制栏显隐。</Note>
        <DataRow label="首帧事件次数" value={String(frames)} />
        <DataRow
          label="原生控制栏 (nativeControls)"
          value={controls ? '显示（播放中自动渐隐时可轻点画面唤出）' : '隐藏（已禁用原生控制层）'}
        />
        <DataRow label="画面适配 (contentFit)" value={fit} />
        <ActionRow>
          <ActionButton
            disabled={state.phase === 'running'}
            label="加载并播放"
            onPress={() =>
              void run(async () => {
                if (player.status !== 'readyToPlay') {
                  await loadSample(player);
                  setLoadGen((g) => g + 1);
                }
                if (player.status !== 'readyToPlay' || player.duration <= 0) {
                  throw new Error(`视频未进入就绪状态：status=${player.status}, duration=${player.duration}`);
                }
                player.loop = true;
                player.play();
                await waitFor(() => player.playing, '视频未开始播放。');
                return `前置断言通过（status=${player.status}，playing=true，duration=${player.duration.toFixed(2)}s，contentFit=${fit}，nativeControls=${controls}）。请切换控制栏与适配模式并人工核对画面。`;
              })
            }
          />
          <ActionButton
            label={controls ? '隐藏控制栏' : '显示控制栏'}
            tone="secondary"
            onPress={() => setControls((value) => !value)}
          />
        </ActionRow>
        <ActionRow>
          {FITS.map((value) => (
            <ActionButton
              key={value}
              label={value}
              tone={value === fit ? 'primary' : 'secondary'}
              onPress={() => setFit(value)}
            />
          ))}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected="人工对比原生控制栏显隐，以及 contain、cover 和 fill 的画面效果。"
          state={state}
          manual
          ready={state.phase === 'success'}
        />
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
