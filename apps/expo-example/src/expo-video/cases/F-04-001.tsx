import { CaseResult, useCaseResult } from '@/src/registry';
import { Image } from 'expo-image';
import { useReleasingSharedObject } from 'expo-modules-core';
import type { VideoThumbnail } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Panel, json } from '../../ui';
import { loadSample, useCasePlayer, VideoPreview } from '../fixture';

function ThumbnailPreview({ image }: { image: VideoThumbnail }) {
  const source = useReleasingSharedObject(() => image, [image]);
  return <Image source={source} style={styles.thumbnail} contentFit="contain" />;
}

export default function ThumbnailCase() {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();
  const [preview, setPreview] = useState<VideoThumbnail | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function verify() {
    await loadSample(player);
    const images = await player.generateThumbnailsAsync([0, 1], { maxWidth: 160, maxHeight: 120 });
    let retained: VideoThumbnail | undefined;
    try {
      const frames = images.map(({ width, height, requestedTime }) => ({ width, height, requestedTime }));
      if (frames.length !== 2 || frames.some((frame, index) => (
        frame.width !== 160 || frame.height !== 120 || frame.requestedTime !== index
      ))) {
        throw new Error(`缩略图数量、尺寸或取帧时间不符：${json(frames)}`);
      }

      const image = images[1];
      if (mounted.current && image) {
        retained = image;
        setPreview(image);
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
          <Text style={styles.specText}>0 秒和 1 秒各返回一张 160 × 120 缩略图，第二帧能正常显示。预览待人工审核。</Text>
        </View>
      </Panel>
      <VideoPreview player={player} />
      <Panel title="原生缩略图">
        {preview && <ThumbnailPreview image={preview} />}
        <ActionButton disabled={state.phase === 'running'} label="生成并检查" onPress={() => void run(verify)} />
        <CaseResult expected="0 秒和 1 秒分别返回一张 160 × 120 缩略图，人工确认第二帧正常显示。" state={state} manual ready={state.phase === 'success'} />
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
