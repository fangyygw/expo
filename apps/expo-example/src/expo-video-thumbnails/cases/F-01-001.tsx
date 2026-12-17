import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import {
  getThumbnailAsync,
  type VideoThumbnailsOptions,
  type VideoThumbnailsResult,
} from 'expo-video-thumbnails';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';

const video = require('../../../assets/live-photo/video.mp4');
const presets: { label: string; options?: VideoThumbnailsOptions }[] = [
  { label: '默认取帧' },
  { label: '取 1500 ms', options: { time: 1500 } },
  { label: '首帧质量 0.3', options: { time: 0, quality: 0.3 } },
];
const expected = '返回可预览的缩略图 URI，宽高为正，文件有内容，预览尺寸与返回值一致。';

type Preview = { thumbnail: VideoThumbnailsResult; label: string; size: number };

function removeThumbnail(file: File | null) {
  try {
    if (file?.exists) file.delete();
  } catch (error) {
    console.warn('清理视频缩略图失败', error);
  }
}

export default function VideoThumbnailScenario() {
  const { state, run } = useCaseResult();
  const [preview, setPreview] = useState<Preview>();
  const [imageResult, setImageResult] = useState<{ uri: string; error?: string }>();
  const fileRef = useRef<File | null>(null);
  const active = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      removeThumbnail(fileRef.current);
      fileRef.current = null;
    };
  }, []);

  function verify({ label, options }: (typeof presets)[number]) {
    if (busy.current) return;
    busy.current = true;
    setPreview(undefined);
    setImageResult(undefined);
    removeThumbnail(fileRef.current);
    fileRef.current = null;

    void run(async () => {
      try {
        const { localUri } = await Asset.fromModule(video).downloadAsync();
        if (!localUri) throw new Error('内置视频未返回本地 URI。');
        const thumbnail = options
          ? await getThumbnailAsync(localUri, options)
          : await getThumbnailAsync(localUri);
        const { uri, width, height } = thumbnail;
        if (!uri) throw new Error('取帧未返回缩略图 URI。');
        const file = new File(uri);
        const size = file.size;
        if (!active.current || !(width > 0 && height > 0 && size > 0)) {
          removeThumbnail(file);
          if (!active.current) return '';
          throw new Error('缩略图宽高无效或文件为空。');
        }
        fileRef.current = file;
        setPreview({ thumbnail, label, size });
        return `${label} · ${width} × ${height} · ${size} B`;
      } finally {
        busy.current = false;
      }
    });
  }

  const thumbnail = preview?.thumbnail;
  const result =
    state.phase === 'success' && thumbnail
      ? imageResult?.uri !== thumbnail.uri
        ? { phase: 'running' as const, output: '等待缩略图预览。' }
        : imageResult.error
          ? { phase: 'error' as const, output: imageResult.error }
          : state
      : state;

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用示例内置的 3 秒视频，无需联网。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「默认取帧」，等待预览并记录「宽 × 高」和「文件大小」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「取 1500 ms」，核对「当前操作」，再观察 1.5 秒取帧的预览。'}
          </Text>
          <Text style={styles.text}>
            {'3. 点击「首帧质量 0.3」，比较与默认首帧的画面尺寸、文件大小和清晰度。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 三个操作都返回非空的缩略图 URI 和正数宽高，文件大小大于 0。'}
          </Text>
          <Text style={styles.text}>{'• 预览能打开，尺寸与返回值一致，Result 显示当前操作。'}</Text>
          <Text style={styles.text}>
            {
              '• 低质量选项仍应有可用首帧，可记录文件大小变化；不以不同时间点的画面必须不同作为通过条件。'
            }
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="缩略图预览">
        <ActionRow>
          {presets.map((preset) => (
            <ActionButton
              key={preset.label}
              label={preset.label}
              disabled={state.phase === 'running'}
              onPress={() => verify(preset)}
            />
          ))}
        </ActionRow>
        {preview && (
          <>
            <View style={styles.preview}>
              <Image
                key={preview.thumbnail.uri}
                accessibilityLabel={preview.label + '的缩略图'}
                source={{ uri: preview.thumbnail.uri }}
                style={styles.image}
                contentFit="contain"
                onLoad={({ source }) => {
                  const { uri, width, height } = preview.thumbnail;
                  setImageResult({
                    uri,
                    error:
                      source.width === width && source.height === height
                        ? undefined
                        : `预览尺寸 ${source.width} × ${source.height} 与返回值 ${width} × ${height} 不一致。`,
                  });
                }}
                onError={({ error }) =>
                  setImageResult({ uri: preview.thumbnail.uri, error: error || '缩略图预览失败。' })
                }
              />
            </View>
            <DataRow label="当前操作" value={preview.label} />
            <DataRow
              label="宽 × 高"
              value={`${preview.thumbnail.width} × ${preview.thumbnail.height}`}
            />
            <DataRow label="文件大小" value={`${preview.size} B`} />
            <DataRow label="缩略图 URI" value={preview.thumbnail.uri} />
          </>
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={result} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  preview: { height: 180, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
