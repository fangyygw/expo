import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import {
  getThumbnailAsync,
  type VideoThumbnailsResult,
} from 'expo-video-thumbnails';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Field, Panel, palette } from '../../ui';

const DOMESTIC_SOURCES = [
  {
    label: 'W3School 国内源 (788KB)',
    uri: 'https://www.w3school.com.cn/example/html5/mov_bbb.mp4',
  },
  {
    label: '火山引擎 CDN (4.7MB)',
    uri: 'https://sf1-cdn-tos.huoshanstatic.com/obj/media-fe/xgplayer_doc_video/mp4/xgplayer-demo-360p.mp4',
  },
] as const;

const DEFAULT_HEADERS = JSON.stringify(
  {
    'X-Expo-Test': 'video-thumbnails',
    'Cache-Control': 'no-cache',
  },
  null,
  0
);

const expected =
  '从国内远程 HTTPS 视频源按指定时间和自定义 headers 提取缩略图，返回有效 URI、正数宽高和非零文件大小，且预览尺寸与返回值一致。';

type Preview = {
  thumbnail: VideoThumbnailsResult;
  label: string;
  size: number;
  sourceUrl: string;
  headerKeys: string;
};

function removeThumbnail(file: File | null) {
  try {
    if (file?.exists) file.delete();
  } catch (error) {
    console.warn('清理远程视频缩略图失败', error);
  }
}

function parseInputs(rawUrl: string, rawHeaders: string): {
  url: string;
  headers: Record<string, string>;
} {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl.trim());
  } catch {
    throw new CaseConditionError('请输入有效的 http:// 或 https:// 远程视频地址。');
  }
  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new CaseConditionError('远程视频地址必须使用 http:// 或 https:// 协议。');
  }

  let parsedHeaders: unknown;
  try {
    parsedHeaders = rawHeaders.trim() ? JSON.parse(rawHeaders) : {};
  } catch {
    throw new CaseConditionError('请求头必须是合法的 JSON 对象，例如 {"X-Expo-Test":"1"}。');
  }
  if (
    typeof parsedHeaders !== 'object' ||
    parsedHeaders === null ||
    Array.isArray(parsedHeaders) ||
    Object.values(parsedHeaders).some((value) => typeof value !== 'string')
  ) {
    throw new CaseConditionError('请求头必须是键值均为字符串的 JSON 对象。');
  }

  return {
    url: parsedUrl.href,
    headers: parsedHeaders as Record<string, string>,
  };
}

export default function RemoteVideoThumbnailCase() {
  const { state, run } = useCaseResult();
  const [urlInput, setUrlInput] = useState<string>(DOMESTIC_SOURCES[0].uri);
  const [headersInput, setHeadersInput] = useState<string>(DEFAULT_HEADERS);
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

  function extract(label: string, time: number, quality: number) {
    if (busy.current) return;
    busy.current = true;
    setPreview(undefined);
    setImageResult(undefined);
    removeThumbnail(fileRef.current);
    fileRef.current = null;

    void run(async () => {
      try {
        const { url, headers } = parseInputs(urlInput, headersInput);
        const start = Date.now();
        const thumbnail = await getThumbnailAsync(url, { time, quality, headers });
        const elapsed = Date.now() - start;
        const { uri, width, height } = thumbnail;
        if (!uri) throw new Error('远程取帧未返回缩略图 URI。');

        const file = new File(uri);
        const size = file.size;
        if (!active.current || !(width > 0 && height > 0 && size > 0)) {
          removeThumbnail(file);
          if (!active.current) return '';
          throw new Error('远程缩略图宽高无效或文件为空。');
        }
        fileRef.current = file;
        const headerKeys = Object.keys(headers).join(', ') || '无';
        setPreview({ thumbnail, label, size, sourceUrl: url, headerKeys });
        return `${label} · ${width} × ${height} · ${size} B · ${elapsed} ms · headers=[${headerKeys}]`;
      } finally {
        busy.current = false;
      }
    });
  }

  const thumbnail = preview?.thumbnail;
  const result =
    state.phase === 'success' && thumbnail
      ? imageResult?.uri !== thumbnail.uri
        ? { phase: 'running' as const, output: '等待远程缩略图预览。' }
        : imageResult.error
          ? { phase: 'error' as const, output: imageResult.error }
          : state
      : state;

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；设备需连接公网（默认使用国内可直连的 HTTPS MP4 源，无需翻墙）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 保持默认的国内视频源（或切换下方预设源 / 手动输入 URL 与 headers）。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「远程取帧(1000ms + headers)」，等待拉取并观察预览图、耗时与宽高数据。'}
          </Text>
          <Text style={styles.text}>
            {'3. 点击「低质量取帧(0ms, quality 0.3)」，比较文件大小变化并确认预览尺寸与返回值一致。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 两个操作均能通过远程 URL + headers 成功生成缩略图，文件大小大于 0 且宽高为正。'}
          </Text>
          <Text style={styles.text}>
            {'• 缩略图正常渲染且实际尺寸与返回值一致，Result 自动判定 PASS。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="国内远程视频源与 headers">
        <View style={styles.chipRow}>
          {DOMESTIC_SOURCES.map((source) => {
            const selected = urlInput.trim() === source.uri;
            return (
              <Pressable
                key={source.uri}
                style={[styles.chip, selected && styles.chipActive]}
                onPress={() => setUrlInput(source.uri)}
              >
                <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                  {source.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Field
          label="远程视频 URL"
          value={urlInput}
          onChangeText={setUrlInput}
          placeholder="https://www.w3school.com.cn/example/html5/mov_bbb.mp4"
        />
        <Field
          label="自定义 headers (JSON)"
          value={headersInput}
          onChangeText={setHeadersInput}
          placeholder='{"X-Expo-Test":"video-thumbnails"}'
        />
        <ActionRow>
          <ActionButton
            label="远程取帧(1000ms + headers)"
            disabled={state.phase === 'running'}
            onPress={() => extract('远程 1000ms + headers', 1000, 0.8)}
          />
          <ActionButton
            label="低质量取帧(0ms, quality 0.3)"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => extract('远程 0ms quality 0.3', 0, 0.3)}
          />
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
                  setImageResult({ uri: preview.thumbnail.uri, error: error || '远程缩略图预览失败。' })
                }
              />
            </View>
            <DataRow label="当前操作" value={preview.label} />
            <DataRow label="视频源" value={preview.sourceUrl} />
            <DataRow label="请求头字段" value={preview.headerKeys} />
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: '#2563EB',
  },
  chipText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  preview: { height: 180, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
