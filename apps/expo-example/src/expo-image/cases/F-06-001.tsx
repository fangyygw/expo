import { CaseResult, type CaseResultState } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
} from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import animationGif from '../../../assets/image/animation.gif';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  formatError,
  Panel,
  Tag,
} from '@/src/ui';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '操作成功' };
  if (phase === 'error') return { tone: 'danger', text: '执行失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待操作' };
}

export default function F06001() {
  const imageRef = useRef<Image>(null);
  const [autoplay, setAutoplay] = useState(true);
  const [mountKey, setMountKey] = useState(0);
  const [playbackState, setPlaybackState] = useState<'playing' | 'stopped'>('playing');
  const [meta, setMeta] = useState<{
    width?: number;
    height?: number;
    isAnimated?: boolean;
    mediaType?: string | null;
  }>({});
  const [result, setResult] = useState<CaseResultState>({ phase: 'idle' });

  const handleToggleAutoplay = (nextAutoplay: boolean) => {
    setAutoplay(nextAutoplay);
    setPlaybackState(nextAutoplay ? 'playing' : 'stopped');
    setMountKey(n => n + 1);
    setResult({
      phase: 'running',
      output: JSON.stringify(
        {
          action: 'remount-with-autoplay',
          autoplay: nextAutoplay,
        },
        null,
        2
      ),
    });
  };

  const handleStartAnimating = async () => {
    if (!imageRef.current) {
      setResult({ phase: 'error', conditionUnmet: true, output: 'imageRef.current 为空，无法调用 startAnimating()' });
      return;
    }
    setResult({ phase: 'running', output: '正在调用 ref.current.startAnimating()...' });
    try {
      await imageRef.current.startAnimating();
      setPlaybackState('playing');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'startAnimating()',
            autoplay,
            playbackState: 'playing',
            timestamp: new Date().toISOString(),
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleStopAnimating = async () => {
    if (!imageRef.current) {
      setResult({ phase: 'error', conditionUnmet: true, output: 'imageRef.current 为空，无法调用 stopAnimating()' });
      return;
    }
    setResult({ phase: 'running', output: '正在调用 ref.current.stopAnimating()...' });
    try {
      await imageRef.current.stopAnimating();
      setPlaybackState('stopped');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'stopAnimating()',
            autoplay,
            playbackState: 'stopped',
            timestamp: new Date().toISOString(),
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      isAnimated: event.source.isAnimated,
      mediaType: event.source.mediaType,
    };
    setMeta(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          autoplay,
          expectedInitialPlayback: autoplay ? 'playing' : 'stopped',
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    setResult({
      phase: 'error',
      output: JSON.stringify({ event: 'onError', error: event.error }, null, 2),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置本地动图资源 assets/image/animation.gif，无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 默认 autoplay=true，观察 GIF 进入页面后是否自动循环播放。</Text>
          <Text style={styles.specText}>2. 点击「stopAnimating()」暂停播放，再点击「startAnimating()」恢复播放。</Text>
          <Text style={styles.specText}>3. 点击「autoplay = false」重新挂载组件，观察首帧静止；再点「startAnimating()」手动启动。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• autoplay=true 时自动播放，autoplay=false 时加载后静止于首帧。</Text>
          <Text style={styles.specText}>• stopAnimating() 与 startAnimating() 均可可靠暂停与恢复动图播放，无异常报错。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`gif-${autoplay ? 'auto' : 'manual'}-${mountKey}`}
            ref={imageRef}
            autoplay={autoplay}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={animationGif}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="autoplay = true"
            onPress={() => handleToggleAutoplay(true)}
            tone={autoplay ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="autoplay = false"
            onPress={() => handleToggleAutoplay(false)}
            tone={!autoplay ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="startAnimating()"
            onPress={() => {
              void handleStartAnimating();
            }}
            tone="primary"
          />
          <ActionButton
            label="stopAnimating()"
            onPress={() => {
              void handleStopAnimating();
            }}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="autoplay 属性" value={String(autoplay)} />
        <DataRow label="当前播放状态" value={playbackState === 'playing' ? '播放中 (playing)' : '已暂停 (stopped)'} />
        <DataRow
          label="图片尺寸"
          value={meta.width && meta.height ? `${meta.width} × ${meta.height}` : '-'}
        />
        <DataRow
          label="isAnimated"
          value={meta.isAnimated !== undefined ? String(meta.isAnimated) : '-'}
        />
        <CaseResult state={result} expected="人工确认动图的自动播放、首帧静止、暂停和恢复。" manual />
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
  previewBox: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
