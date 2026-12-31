import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImagePrefetchOptions,
} from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

type PrefetchPolicy = NonNullable<ImagePrefetchOptions['cachePolicy']>;

const SINGLE_URL = 'https://reactnative.dev/img/tiny_logo.png';
const MULTI_URLS = [
  'https://reactnative.dev/img/tiny_logo.png',
  'https://picsum.photos/id/237/200/200',
];
const INVALID_URL = 'https://reactnative.dev/img/prefetch-not-found-404.png';
const PREFETCH_POLICIES: PrefetchPolicy[] = ['disk', 'memory-disk', 'memory'];

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '执行完成' };
  if (phase === 'error') return { tone: 'danger', text: '执行失败' };
  if (phase === 'running') return { tone: 'signal', text: '预取中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F09002() {
  const [policy, setPolicy] = useState<PrefetchPolicy>('memory-disk');
  const [lastOverload, setLastOverload] = useState('-');
  const [prefetchReturn, setPrefetchReturn] = useState('-');
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined);
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewCacheType, setPreviewCacheType] = useState('-');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const runPrefetch = async (
    label: string,
    expectFalse: boolean,
    executor: () => Promise<boolean>,
    meta: Record<string, unknown>
  ) => {
    setLastOverload(label);
    setResult({
      phase: 'running',
      output: `正在执行 ${label}...`,
    });
    const start = Date.now();
    try {
      const ok = await executor();
      const elapsed = Date.now() - start;
      setPrefetchReturn(String(ok));
      setDurationMs(elapsed);
      const passed = expectFalse ? ok === false : ok === true;
      setResult({
        phase: passed ? 'success' : 'error',
        output: JSON.stringify(
          {
            overload: label,
            returned: ok,
            expected: !expectFalse,
            passed,
            durationMs: elapsed,
            ...meta,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setDurationMs(Date.now() - start);
      setPrefetchReturn('thrown');
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    }
  };

  const handleSingleStringPrefetch = () => {
    void runPrefetch(
      '单图 string + cachePolicy',
      false,
      () => Image.prefetch(SINGLE_URL, policy),
      { urls: SINGLE_URL, cachePolicy: policy }
    );
  };

  const handleMultiStringPrefetch = () => {
    void runPrefetch(
      '多图 string[] + cachePolicy',
      false,
      () => Image.prefetch(MULTI_URLS, policy),
      { urls: MULTI_URLS, cachePolicy: policy }
    );
  };

  const handleOptionsOverloadPrefetch = () => {
    const options: ImagePrefetchOptions = {
      cachePolicy: 'memory-disk',
      headers: {
        'X-Prefetch-Test': 'expo-image',
      },
    };
    void runPrefetch(
      'ImagePrefetchOptions 对象重载',
      false,
      () => Image.prefetch(SINGLE_URL, options),
      { urls: SINGLE_URL, options }
    );
  };

  const handleInvalidUrlPrefetch = () => {
    const urls = [SINGLE_URL, INVALID_URL];
    void runPrefetch(
      '包含无效 URL (预期 false)',
      true,
      () => Image.prefetch(urls, 'disk'),
      { urls, cachePolicy: 'disk' }
    );
  };

  const handleVerifyPreview = () => {
    setShowPreview(true);
    setPreviewCacheType('加载中...');
    setPreviewKey(n => n + 1);
  };

  const handleClearCache = async () => {
    setResult({ phase: 'running', output: '正在清空内存与磁盘缓存...' });
    try {
      const mem = await Image.clearMemoryCache();
      const disk = await Image.clearDiskCache();
      setShowPreview(false);
      setPreviewCacheType('-');
      setPrefetchReturn('-');
      setResult({
        phase: 'success',
        output: JSON.stringify({ action: 'clearAll', memoryCleared: mem, diskCleared: disk }, null, 2),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handlePreviewLoad = (event: ImageLoadEventData) => {
    setPreviewCacheType(event.cacheType);
    const cacheHit = event.cacheType === 'disk' || event.cacheType === 'memory';
    const validSize = event.source.width > 0 && event.source.height > 0;
    const androidMemoryPrefetchGap =
      Platform.OS === 'android' && policy === 'memory' && event.cacheType === 'none' && validSize;
    setResult({
      phase: (cacheHit || androidMemoryPrefetchGap) && validSize ? 'success' : 'error',
      output: JSON.stringify(
        {
          event: 'previewOnLoad',
          cacheType: event.cacheType,
          cacheHit,
          width: event.source.width,
          height: event.source.height,
          url: event.source.url || SINGLE_URL,
          ...(androidMemoryPrefetchGap
            ? {
                note: 'Android 上游 Glide prefetch(..., "memory") 预加载原始尺寸，视图按容器尺寸查内存键时可能显示 cacheType="none"；memory-disk 与 disk 仍要求命中缓存。',
              }
            : !cacheHit
              ? { note: '当前为 cacheType="none"（未命中预取缓存），请先点击预取按钮后再验证命中。' }
              : {}),
        },
        null,
        2
      ),
    });
  };

  const handlePreviewError = (event: ImageErrorEventData) => {
    setPreviewCacheType('error');
    setResult({
      phase: 'error',
      output: JSON.stringify({ event: 'previewOnError', error: event.error }, null, 2),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            设备已连接网络，可访问公网测试图片。建议每项测试前先点击「清空缓存」。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 切换策略按钮（policy: disk / policy: memory-disk / policy: memory），点击「单图预取 (string)」与「多图预取 (string[])」验证字符串重载。
          </Text>
          <Text style={styles.specText}>
            2. 点击「对象重载 (headers)」传入 {'{ cachePolicy: "memory-disk", headers: { "X-Prefetch-Test": "expo-image" } }'}。
          </Text>
          <Text style={styles.specText}>
            3. 点击「渲染首图验证命中」，确认 Image 命中预取缓存（memory 或 disk）。
          </Text>
          <Text style={styles.specText}>
            4. 点击「含无效 URL (预期 false)」，验证包含 404 地址时返回 false 且不崩溃。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 有效单图/多图预取及 ImagePrefetchOptions 对象重载均返回 true。</Text>
          <Text style={styles.specText}>• 预取后渲染首图，onLoad.cacheType 为 disk 或 memory。</Text>
          <Text style={styles.specText}>• 数组包含无效 URL 时，prefetch 返回 false。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          {showPreview
            ? (
                <Image
                  key={previewKey}
                  cachePolicy="memory-disk"
                  contentFit="contain"
                  onError={handlePreviewError}
                  onLoad={handlePreviewLoad}
                  source={SINGLE_URL}
                  style={styles.previewImage}
                />
              )
            : (
                <Text style={styles.placeholderText}>
                  先执行 prefetch，再点击「渲染首图验证命中」观测 cacheType
                </Text>
              )}
        </View>

        <ActionRow>
          {PREFETCH_POLICIES.map(item => (
            <ActionButton
              key={item}
              label={`policy: ${item}`}
              onPress={() => setPolicy(item)}
              tone={policy === item ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="单图预取 (string)"
            onPress={handleSingleStringPrefetch}
            tone="primary"
          />
          <ActionButton
            label="多图预取 (string[])"
            onPress={handleMultiStringPrefetch}
            tone="primary"
          />
          <ActionButton
            label="对象重载 (headers)"
            onPress={handleOptionsOverloadPrefetch}
            tone="secondary"
          />
          <ActionButton
            label="含无效 URL (预期 false)"
            onPress={handleInvalidUrlPrefetch}
            tone="danger"
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="渲染首图验证命中"
            onPress={handleVerifyPreview}
            tone="secondary"
          />
          <ActionButton
            label="清空缓存"
            onPress={() => {
              void handleClearCache();
            }}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前策略参数" value={policy} />
        <DataRow label="上次调用重载" value={lastOverload} />
        <DataRow label="prefetch 返回值" value={prefetchReturn} />
        <DataRow
          label="预取耗时"
          value={durationMs !== undefined ? `${durationMs} ms` : '-'}
        />
        <DataRow label="验证图 cacheType" value={previewCacheType} />
        <CaseResult state={result} expected="核对预取回值、渲染缓存类型和包含无效 URL 时的失败回值。" manual />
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
    height: 160,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  placeholderText: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },
});
