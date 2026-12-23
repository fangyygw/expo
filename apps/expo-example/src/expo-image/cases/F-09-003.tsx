import { CaseResult, type CaseResultState } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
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

const DEFAULT_URL = 'https://reactnative.dev/img/tiny_logo.png';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '查询完成' };
  if (phase === 'error') return { tone: 'danger', text: '执行失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F09003() {
  const [targetUrl, setTargetUrl] = useState(DEFAULT_URL);
  const [showImage, setShowImage] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [lastQueriedKey, setLastQueriedKey] = useState('-');
  const [cachePath, setCachePath] = useState<string | null | undefined>(undefined);
  const [clearedKey, setClearedKey] = useState<string | null>(null);
  const [missingKeyResult, setMissingKeyResult] = useState('-');
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });

  const activeUrl = targetUrl.trim();

  const handlePrefetch = async () => {
    if (!activeUrl) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入有效的远程图片 URL。' });
      return;
    }
    setResult({ phase: 'running', output: `正在预取至磁盘缓存: ${activeUrl}` });
    try {
      setClearedKey(null);
      const ok = await Image.prefetch(activeUrl, 'disk');
      const path = await Image.getCachePathAsync(activeUrl);
      setLastQueriedKey(activeUrl);
      setCachePath(path);
      setResult({
        phase: ok && path ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'prefetch + getCachePathAsync',
            url: activeUrl,
            prefetchOk: ok,
            cachePath: path,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleLoadImage = () => {
    if (!activeUrl) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入有效的远程图片 URL。' });
      return;
    }
    setClearedKey(null);
    setShowImage(true);
    setReloadKey(n => n + 1);
    setResult({ phase: 'running', output: `通过 <Image> 加载远程图片: ${activeUrl}` });
  };

  const handleQueryExisting = async () => {
    if (!activeUrl) {
      setResult({ phase: 'error', conditionUnmet: true, output: '请输入要查询的 cacheKey / URL。' });
      return;
    }
    setLastQueriedKey(activeUrl);
    setResult({ phase: 'running', output: `正在调用 getCachePathAsync("${activeUrl}")...` });
    try {
      const path = await Image.getCachePathAsync(activeUrl);
      setCachePath(path);
      setResult({
        phase: (clearedKey === activeUrl ? path === null : !!path) ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'getCachePathAsync',
            cacheKey: activeUrl,
            hit: path !== null,
            expectedHit: clearedKey !== activeUrl,
            path,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleQueryMissing = async () => {
    const missingKey = `https://example.invalid/non-existent-f09003-${Date.now()}.png`;
    setLastQueriedKey(missingKey);
    setResult({ phase: 'running', output: `正在查询不存在的 key: ${missingKey}` });
    try {
      const path = await Image.getCachePathAsync(missingKey);
      setMissingKeyResult(path === null ? 'null (符合预期)' : path);
      setResult({
        phase: path === null ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'getCachePathAsync(missingKey)',
            cacheKey: missingKey,
            path,
            expectedNull: path === null,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleClearDisk = async () => {
    setResult({ phase: 'running', output: '正在清空磁盘缓存...' });
    try {
      const cleared = await Image.clearDiskCache();
      const pathAfter = await Image.getCachePathAsync(activeUrl);
      if (cleared) setClearedKey(activeUrl);
      setCachePath(pathAfter);
      setResult({
        phase: cleared && pathAfter === null ? 'success' : 'error',
        output: JSON.stringify({ action: 'clearDiskCache', cleared, pathAfter }, null, 2),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleImageLoad = (event: ImageLoadEventData) => {
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          cacheType: event.cacheType,
          width: event.source.width,
          height: event.source.height,
          tip: '图片已加载，可点击「查询缓存路径」验证磁盘缓存文件。',
        },
        null,
        2
      ),
    });
  };

  const handleImageError = (event: ImageErrorEventData) => {
    setResult({
      phase: 'error',
      output: JSON.stringify({ event: 'onError', error: event.error }, null, 2),
    });
  };

  const status = getStatusMeta(result.phase);
  const pathDisplay = cachePath === undefined ? '-' : cachePath === null ? 'null（未命中）' : cachePath;

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            设备已连接网络，可正常访问目标远程图片 URL。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「预取并查询」或「通过 Image 加载」将远程图片写入磁盘缓存。
          </Text>
          <Text style={styles.specText}>
            2. 点击「查询缓存路径」调用 Image.getCachePathAsync(cacheKey)，观察返回的本地文件路径。
          </Text>
          <Text style={styles.specText}>
            3. 点击「查询不存在的 key」，验证未命中时返回 null。
          </Text>
          <Text style={styles.specText}>
            4. 点击「清空磁盘缓存」后再次点击「查询缓存路径」，验证已变回 null。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 已缓存图片通过 getCachePathAsync 返回非空本地磁盘文件路径。</Text>
          <Text style={styles.specText}>• 不存在的 cacheKey 或清缓存后查询返回 null。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          {showImage && activeUrl
            ? (
                <Image
                  key={`${activeUrl}-${reloadKey}`}
                  cachePolicy="disk"
                  contentFit="contain"
                  onError={handleImageError}
                  onLoad={handleImageLoad}
                  source={activeUrl}
                  style={styles.previewImage}
                />
              )
            : (
                <Text style={styles.placeholderText}>
                  点击「预取并查询」或「通过 Image 加载」写入磁盘缓存
                </Text>
              )}
        </View>

        <Field
          label="目标远程图片 URL / cacheKey"
          onChangeText={setTargetUrl}
          placeholder={DEFAULT_URL}
          value={targetUrl}
        />

        <ActionRow>
          <ActionButton
            label="1. 预取并查询"
            onPress={() => {
              void handlePrefetch();
            }}
            tone="primary"
          />
          <ActionButton
            label="1b. 通过 Image 加载"
            onPress={handleLoadImage}
            tone="secondary"
          />
          <ActionButton
            label="2. 查询缓存路径"
            onPress={() => {
              void handleQueryExisting();
            }}
            tone="primary"
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="3. 查询不存在的 key"
            onPress={() => {
              void handleQueryMissing();
            }}
            tone="secondary"
          />
          <ActionButton
            label="清空磁盘缓存"
            onPress={() => {
              void handleClearDisk();
            }}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="上次查询 key" value={lastQueriedKey} />
        <DataRow label="命中磁盘路径" value={pathDisplay} />
        <DataRow label="缺失 key 返回值" value={missingKeyResult} />
        <CaseResult state={result} expected="按本次操作核对缓存路径：预取成功后存在，缺失键或清除后为 null。" />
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
