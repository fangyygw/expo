import { CaseResult, type CaseResultState } from '@/src/registry';
import { Asset } from 'expo-asset';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageRef,
} from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Field,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

const DEFAULT_CACHE_KEY = 'f09004-sample-roundtrip-key';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '操作成功' };
  if (phase === 'error') return { tone: 'danger', text: '操作失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F09004() {
  const [cacheKey, setCacheKey] = useState(DEFAULT_CACHE_KEY);
  const [writeSourceLabel, setWriteSourceLabel] = useState('-');
  const [previewRef, setPreviewRef] = useState<ImageRef | null>(null);
  const [readMeta, setReadMeta] = useState('-');
  const [missingReadResult, setMissingReadResult] = useState('-');
  const [previewStatus, setPreviewStatus] = useState('-');
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });
  const [previewVersion, setPreviewVersion] = useState(0);

  useEffect(() => {
    // Release only after React has detached the view using the old handle.
    return () => previewRef?.release();
  }, [previewRef]);

  const replacePreviewRef = (nextRef: ImageRef | null) => {
    setPreviewVersion(n => n + 1);
    setPreviewRef(nextRef);
  };

  const activeKey = cacheKey.trim();

  const handleWriteImageRef = async () => {
    if (!activeKey) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入有效的 cacheKey。' });
      return;
    }
    setResult({ phase: 'running', output: '正在通过 Image.loadAsync(samplePng) 加载并写入缓存...' });
    let loadedRef: ImageRef | null = null;
    try {
      loadedRef = await Image.loadAsync(samplePng);
      await Image.writeToCacheAsync(loadedRef, activeKey);
      const diskPath = await Image.getCachePathAsync(activeKey);
      setWriteSourceLabel('ImageRef (Image.loadAsync)');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'writeToCacheAsync(ImageRef)',
            cacheKey: activeKey,
            sourceWidth: loadedRef.width,
            sourceHeight: loadedRef.height,
            diskPath,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    } finally {
      loadedRef?.release();
    }
  };

  const handleWriteLocalUri = async () => {
    if (!activeKey) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入有效的 cacheKey。' });
      return;
    }
    setResult({ phase: 'running', output: '正在通过 expo-asset 获取本地 file:// URI 并写入缓存...' });
    try {
      const asset = Asset.fromModule(samplePng);
      await asset.downloadAsync();
      const localUri = asset.localUri;
      if (!localUri) {
        throw new Error('Asset.downloadAsync() 未返回有效的 localUri');
      }
      await Image.writeToCacheAsync(localUri, activeKey);
      const diskPath = await Image.getCachePathAsync(activeKey);
      setWriteSourceLabel('本地 file:// URI (expo-asset)');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'writeToCacheAsync(fileUri)',
            cacheKey: activeKey,
            localUri,
            diskPath,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleReadFromCache = async () => {
    if (!activeKey) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入有效的 cacheKey。' });
      return;
    }
    setResult({ phase: 'running', output: `正在调用 readFromCacheAsync("${activeKey}")...` });
    try {
      const cachedRef = await Image.readFromCacheAsync(activeKey);
      if (!cachedRef) {
        replacePreviewRef(null);
        setReadMeta('null（未命中）');
        setPreviewStatus('无预览');
        setResult({
          phase: 'error',
          output: JSON.stringify(
            {
              action: 'readFromCacheAsync',
              cacheKey: activeKey,
              result: null,
              tip: '当前 key 未写入缓存，请先点击写入按钮。',
            },
            null,
            2
          ),
        });
        return;
      }

      replacePreviewRef(cachedRef);
      const metaText = `${cachedRef.width} × ${cachedRef.height} (scale=${cachedRef.scale})`;
      setReadMeta(metaText);
      setPreviewStatus('已读回，请核对预览');
      setResult({
        phase: cachedRef.width === 160 && cachedRef.height === 96 ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'readFromCacheAsync',
            cacheKey: activeKey,
            hit: true,
            width: cachedRef.width,
            height: cachedRef.height,
            scale: cachedRef.scale,
            mediaType: cachedRef.mediaType,
            isAnimated: cachedRef.isAnimated ?? false,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleReadMissingKey = async () => {
    const missingKey = `f09004-missing-${Date.now()}`;
    setResult({ phase: 'running', output: `正在读取不存在的 key: ${missingKey}` });
    try {
      const cachedRef = await Image.readFromCacheAsync(missingKey);
      if (cachedRef) {
        cachedRef.release();
      }
      setMissingReadResult(cachedRef === null ? 'null (符合预期)' : '非空（异常）');
      setResult({
        phase: cachedRef === null ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'readFromCacheAsync(missingKey)',
            cacheKey: missingKey,
            result: cachedRef === null ? null : 'unexpected ImageRef',
            expectedNull: cachedRef === null,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleReset = async () => {
    setResult({ phase: 'running', output: '正在清理缓存与预览...' });
    try {
      replacePreviewRef(null);
      const mem = await Image.clearMemoryCache();
      const disk = await Image.clearDiskCache();
      setWriteSourceLabel('-');
      setReadMeta('-');
      setPreviewStatus('-');
      setResult({
        phase: mem && disk ? 'success' : 'error',
        output: JSON.stringify({ action: 'reset', memoryCleared: mem, diskCleared: disk }, null, 2),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handlePreviewLoad = (event: ImageLoadEventData) => {
    setPreviewStatus(`已渲染 (${event.source.width} × ${event.source.height})`);
  };

  const handlePreviewError = (event: ImageErrorEventData) => {
    setPreviewStatus(`渲染失败: ${event.error}`);
    setResult({ phase: 'error', output: `缓存引用渲染失败: ${event.error}` });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置静态资源 assets/image/sample.png，离线即可测试磁盘缓存写入与读取往返。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「写入 ImageRef」通过 Image.loadAsync 加载 sample.png 并调用 Image.writeToCacheAsync 写入。
          </Text>
          <Text style={styles.specText}>
            2. 点击「读取缓存并预览」调用 Image.readFromCacheAsync(cacheKey)，检查返回的 ImageRef 与上方预览渲染。
          </Text>
          <Text style={styles.specText}>
            3. 点击「清空缓存」后点击「写入本地 file:// URI」（通过 expo-asset 下载 sample.png），再次点击「读取缓存并预览」。
          </Text>
          <Text style={styles.specText}>
            4. 点击「读取不存在的 key」，验证未命中时返回 null。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• ImageRef 与本地 file:// URI 两种写入方式均成功落盘。</Text>
          <Text style={styles.specText}>• readFromCacheAsync 返回 160 × 96 的 ImageRef，两次读取后都能显示同一张图。</Text>
          <Text style={styles.specText}>• 读取不存在的 cacheKey 返回 null。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          {previewRef
            ? (
                <Image
                  key={previewVersion}
                  contentFit="contain"
                  onDisplay={() => setPreviewStatus(`已显示 (${previewRef.width} × ${previewRef.height})`)}
                  onError={handlePreviewError}
                  onLoad={handlePreviewLoad}
                  source={previewRef}
                  style={styles.previewImage}
                />
              )
            : (
                <Text style={styles.placeholderText}>
                  写入缓存后点击「读取缓存并预览」查看 readFromCacheAsync 返回的 ImageRef
                </Text>
              )}
        </View>

        <Field
          label="自定义 cacheKey"
          onChangeText={setCacheKey}
          placeholder={DEFAULT_CACHE_KEY}
          value={cacheKey}
        />

        <ActionRow>
          <ActionButton
            label="1a. 写入 ImageRef"
            onPress={() => {
              void handleWriteImageRef();
            }}
            tone="primary"
          />
          <ActionButton
            label="1b. 写入本地 file:// URI"
            onPress={() => {
              void handleWriteLocalUri();
            }}
            tone="primary"
          />
          <ActionButton
            label="2. 读取缓存并预览"
            onPress={() => {
              void handleReadFromCache();
            }}
            tone="secondary"
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="3. 读取不存在的 key"
            onPress={() => {
              void handleReadMissingKey();
            }}
            tone="secondary"
          />
          <ActionButton
            label="清空缓存与预览"
            onPress={() => {
              void handleReset();
            }}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前 cacheKey" value={activeKey || '-'} />
        <DataRow label="最近写入源" value={writeSourceLabel} />
        <DataRow label="读取 ImageRef 信息" value={readMeta} />
        <DataRow label="预览渲染状态" value={previewStatus} />
        <DataRow label="缺失 key 返回值" value={missingReadResult} />
        <CaseResult state={result} expected="核对写入、有效引用及缺失键回值，人工确认缓存图实际显示。" manual />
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
  placeholderText: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },
});
