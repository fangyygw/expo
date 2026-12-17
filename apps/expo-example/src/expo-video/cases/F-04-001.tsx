import { CaseResult, useCaseResult } from '@/src/registry';
import { Image } from 'expo-image';
import { useReleasingSharedObject } from 'expo-modules-core';
import type { VideoThumbnail } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Panel, json } from '../../ui';
import { loadSample, useCasePlayer, VideoPreview } from '../fixture';

type Preview = {
  image: VideoThumbnail;
  onDisplay: () => void;
  onError: (message: string) => void;
};

function ThumbnailPreview({ preview }: { preview: Preview }) {
  const source = useReleasingSharedObject(() => preview.image, [preview.image]);
  return (
    <Image
      source={source}
      style={styles.thumbnail}
      contentFit="contain"
      onDisplay={preview.onDisplay}
      onError={({ error }) => preview.onError(error)}
    />
  );
}

export default function ThumbnailCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const [preview, setPreview] = useState<Preview | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function verify() {
    await loadSample(player);
    const images = await player.generateThumbnailsAsync([0, 1], { maxWidth: 160, maxHeight: 120 });
    let retained: VideoThumbnail | undefined;
    try {
      const frames = images.map(({ width, height, requestedTime }) => ({
        width,
        height,
        requestedTime,
      }));
      if (
        frames.length !== 2 ||
        frames.some(
          (frame, index) =>
            frame.width !== 160 || frame.height !== 120 || frame.requestedTime !== index
        )
      ) {
        throw new Error(`缩略图数量、尺寸或取帧时间不符：${json(frames)}`);
      }

      const image = images[1];
      if (mounted.current && image) {
        retained = image;
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('等待第二帧显示超时。')), 4000);
          setPreview({
            image,
            onDisplay: () => {
              clearTimeout(timeout);
              resolve();
            },
            onError: (message) => {
              clearTimeout(timeout);
              reject(new Error('第二帧显示失败：' + message));
            },
          });
        });
      }
      return json(frames);
    } finally {
      for (const image of images) {
        if (image !== retained) image.release();
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置视频样例，当前环境支持视频提帧。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「生成并检查」。</Text>
          <Text style={styles.specText}>2. 查看 Result 的取帧时间与尺寸，再观察第二帧预览。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            0 秒和 1 秒各返回一张 160 × 120 缩略图，第二帧收到显示完成回调。
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="原生缩略图">
        <VideoPreview player={player} />
        {preview && <ThumbnailPreview preview={preview} />}
        <ActionButton
          disabled={state.phase === 'running'}
          label="生成并检查"
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="两张缩略图的时间和尺寸正确，第二帧收到显示完成回调。" state={state} />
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
  thumbnail: { width: '100%', height: 160, backgroundColor: '#000000', borderRadius: 12 },
});
