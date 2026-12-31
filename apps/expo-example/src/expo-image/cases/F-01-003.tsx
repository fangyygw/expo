import { CaseResult, type CaseResultState } from '@/src/registry';
/* eslint-disable @stylistic/max-len */
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageSource,
} from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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

const PRIMARY_URL = 'https://picsum.photos/id/1025/400/300';
const SECONDARY_URL = 'https://picsum.photos/id/237/400/300';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '通过 / 已完成' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01003() {
  const [urlInput, setUrlInput] = useState(PRIMARY_URL);
  const [activeUri, setActiveUri] = useState(PRIMARY_URL);
  const [cacheKeyInput, setCacheKeyInput] = useState('expo-image-f01003-custom-key');
  const [activeCacheKey, setActiveCacheKey] = useState('expo-image-f01003-custom-key');
  const [headerValue, setHeaderValue] = useState('harmony-expo-image-test');
  const [authToken, setAuthToken] = useState('Bearer demo-token-003');
  const [reloadKey, setReloadKey] = useState(0);
  const [cachePath, setCachePath] = useState<string | null | undefined>(undefined);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    url?: string;
  }>({});
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });

  const headers: Record<string, string> = {
    'Authorization': authToken.trim() || 'Bearer demo-token-003',
    'X-Expo-Test-Header': headerValue.trim() || 'harmony-expo-image-test',
  };

  const source: ImageSource = {
    cacheKey: activeCacheKey,
    headers,
    uri: activeUri,
  };

  const applyAndLoad = (nextUri: string, nextCacheKey: string) => {
    const trimmedUri = nextUri.trim();
    const trimmedKey = nextCacheKey.trim();
    if (!trimmedUri || !trimmedKey) {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: 'URL 与自定义 cacheKey 均不能为空。',
      });
      return;
    }

    setUrlInput(trimmedUri);
    setActiveUri(trimmedUri);
    setCacheKeyInput(trimmedKey);
    setActiveCacheKey(trimmedKey);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: JSON.stringify(
        {
          action: 'loadWithHeadersAndCacheKey',
          uri: trimmedUri,
          cacheKey: trimmedKey,
          headers,
        },
        null,
        2
      ),
    });
  };

  const handleSwapUrlKeepKey = () => {
    const nextUri = activeUri === PRIMARY_URL ? SECONDARY_URL : PRIMARY_URL;
    applyAndLoad(nextUri, activeCacheKey);
  };

  const handleQueryCachePath = async () => {
    const keyToCheck = activeCacheKey.trim();
    setResult({
      phase: 'running',
      output: `正在查询 Image.getCachePathAsync(${JSON.stringify(keyToCheck)})...`,
    });
    try {
      const path = await Image.getCachePathAsync(keyToCheck);
      setCachePath(path);
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            api: 'Image.getCachePathAsync',
            cacheKey: keyToCheck,
            cacheHit: path !== null,
            cachePath: path,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    }
  };

  const handleClearCache = async () => {
    setResult({
      phase: 'running',
      output: '正在清空内存与磁盘缓存...',
    });
    try {
      const [memoryCleared, diskCleared] = await Promise.all([
        Image.clearMemoryCache(),
        Image.clearDiskCache(),
      ]);
      const pathAfterClear = await Image.getCachePathAsync(activeCacheKey);
      setCachePath(pathAfterClear);
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'clearCache',
            memoryCleared,
            diskCleared,
            cacheKey: activeCacheKey,
            cachePathAfterClear: pathAfterClear,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    }
  };

  const handleLoad = async (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      url: event.source.url,
    };
    setLoadInfo(info);
    let resolvedCachePath: string | null = null;
    try {
      resolvedCachePath = await Image.getCachePathAsync(activeCacheKey);
      setCachePath(resolvedCachePath);
    } catch {
      resolvedCachePath = null;
    }
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          requestUri: activeUri,
          cacheKey: activeCacheKey,
          headers,
          cachePath: resolvedCachePath,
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
      output: JSON.stringify(
        {
          event: 'onError',
          requestUri: activeUri,
          cacheKey: activeCacheKey,
          headers,
          error: event.error,
        },
        null,
        2
      ),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            测试设备已联网，可访问远程测试图片地址；支持 disk 缓存策略与 getCachePathAsync 接口。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 配置自定义请求头与 cacheKey，点击「应用 Headers 与 cacheKey 加载」加载主图并写入磁盘缓存。</Text>
          <Text style={styles.specText}>2. 点击「查询 getCachePathAsync」核对自定义 cacheKey 已命中磁盘路径。</Text>
          <Text style={styles.specText}>3. 点击「换 URL 但复用 cacheKey」，验证相同 cacheKey 直接复用既有缓存（cacheType 为 disk/memory）。</Text>
          <Text style={styles.specText}>4. 点击「清空缓存」后再次查询 getCachePathAsync，验证缓存已被清除。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 携带自定义 headers 与 cacheKey 能正常加载图片，不报错。</Text>
          <Text style={styles.specText}>• 加载完成后 Image.getCachePathAsync(cacheKey) 返回非空本地文件路径。</Text>
          <Text style={styles.specText}>• 复用同一 cacheKey 切换 URL 时命中已有缓存，清缓存后 getCachePathAsync 返回 null。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${activeUri}-${activeCacheKey}-${reloadKey}`}
            cachePolicy="disk"
            contentFit="contain"
            onError={handleError}
            onLoad={(event) => {
              void handleLoad(event);
            }}
            source={source}
            style={styles.previewImage}
          />
        </View>

        <Field
          label="远程图片 URL"
          onChangeText={setUrlInput}
          placeholder={PRIMARY_URL}
          value={urlInput}
        />

        <Field
          label="自定义 cacheKey"
          onChangeText={setCacheKeyInput}
          placeholder="expo-image-f01003-custom-key"
          value={cacheKeyInput}
        />

        <Field
          label="请求头 X-Expo-Test-Header"
          onChangeText={setHeaderValue}
          placeholder="harmony-expo-image-test"
          value={headerValue}
        />

        <Field
          label="请求头 Authorization"
          onChangeText={setAuthToken}
          placeholder="Bearer demo-token-003"
          value={authToken}
        />

        <ActionRow>
          <ActionButton
            label="应用 Headers 与 cacheKey 加载"
            onPress={() => applyAndLoad(urlInput, cacheKeyInput)}
            tone="primary"
          />
          <ActionButton
            label="换 URL 但复用 cacheKey"
            onPress={handleSwapUrlKeepKey}
            tone="secondary"
          />
          <ActionButton
            label="查询 getCachePathAsync"
            onPress={() => {
              void handleQueryCachePath();
            }}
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
        <DataRow label="当前请求 URL" value={activeUri} />
        <DataRow label="自定义 cacheKey" value={activeCacheKey} />
        <DataRow label="请求头 headers" value={JSON.stringify(headers)} />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <DataRow
          label="getCachePathAsync"
          value={cachePath === undefined ? '-' : cachePath === null ? 'null（未命中）' : cachePath}
        />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="核对请求头、缓存键和路径回读，并对比复用缓存键前后的预览。" manual />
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
