import { CaseResult } from '@/src/registry';
import { Image, type ImageRef } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

const LOCAL_SEED_KEY = 'f09005-clear-cache-seed-key';
const REMOTE_SEED_URL = 'https://reactnative.dev/img/tiny_logo.png';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '操作完成' };
  if (phase === 'error') return { tone: 'danger', text: '操作失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F09005() {
  const [activeKey, setActiveKey] = useState(LOCAL_SEED_KEY);
  const [diskPath, setDiskPath] = useState<string | null | undefined>(undefined);
  const [memoryClearRes, setMemoryClearRes] = useState('-');
  const [diskClearRes, setDiskClearRes] = useState('-');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const handleSeedLocal = async () => {
    setActiveKey(LOCAL_SEED_KEY);
    setResult({ phase: 'running', output: '正在写入本地测试缓存并确认磁盘路径...' });
    let loadedRef: ImageRef | null = null;
    try {
      loadedRef = await Image.loadAsync(samplePng);
      await Image.writeToCacheAsync(loadedRef, LOCAL_SEED_KEY);
      const path = await Image.getCachePathAsync(LOCAL_SEED_KEY);
      setDiskPath(path);
      setResult({
        phase: path ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'seedLocalCache',
            cacheKey: LOCAL_SEED_KEY,
            diskCacheHit: path !== null,
            diskPath: path,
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

  const handleSeedRemote = async () => {
    setActiveKey(REMOTE_SEED_URL);
    setResult({ phase: 'running', output: `正在预取远程测试图片: ${REMOTE_SEED_URL}` });
    try {
      const ok = await Image.prefetch(REMOTE_SEED_URL, 'memory-disk');
      const path = await Image.getCachePathAsync(REMOTE_SEED_URL);
      setDiskPath(path);
      setResult({
        phase: ok && path ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'seedRemotePrefetch',
            cacheKey: REMOTE_SEED_URL,
            prefetchOk: ok,
            diskCacheHit: path !== null,
            diskPath: path,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleClearMemory = async () => {
    setResult({ phase: 'running', output: '正在调用 Image.clearMemoryCache()...' });
    try {
      const cleared = await Image.clearMemoryCache();
      const pathAfter = await Image.getCachePathAsync(activeKey);
      setMemoryClearRes(String(cleared));
      setDiskPath(pathAfter);
      setResult({
        phase: cleared ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'clearMemoryCache',
            returned: cleared,
            cacheKey: activeKey,
            diskPathAfter: pathAfter,
            note: '仅清理内存缓存时，磁盘缓存文件通常仍保持命中。',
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
    setResult({ phase: 'running', output: '正在调用 Image.clearDiskCache()...' });
    try {
      const cleared = await Image.clearDiskCache();
      const pathAfter = await Image.getCachePathAsync(activeKey);
      setDiskClearRes(String(cleared));
      setDiskPath(pathAfter);
      setResult({
        phase: cleared && pathAfter === null ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'clearDiskCache',
            returned: cleared,
            cacheKey: activeKey,
            diskPathAfter: pathAfter,
            diskClearedVerified: pathAfter === null,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleClearAll = async () => {
    setResult({ phase: 'running', output: '正在清理内存与磁盘全部缓存...' });
    try {
      const memCleared = await Image.clearMemoryCache();
      const diskCleared = await Image.clearDiskCache();
      const pathAfter = await Image.getCachePathAsync(activeKey);
      setMemoryClearRes(String(memCleared));
      setDiskClearRes(String(diskCleared));
      setDiskPath(pathAfter);
      setResult({
        phase: memCleared && diskCleared && pathAfter === null ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'clearAll',
            clearMemoryCache: memCleared,
            clearDiskCache: diskCleared,
            cacheKey: activeKey,
            diskPathAfter: pathAfter,
            diskClearedVerified: pathAfter === null,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleRecheck = async () => {
    setResult({ phase: 'running', output: `正在复查 getCachePathAsync("${activeKey}")...` });
    try {
      const path = await Image.getCachePathAsync(activeKey);
      setDiskPath(path);
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'recheckDiskCache',
            cacheKey: activeKey,
            diskCacheHit: path !== null,
            diskPath: path,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const status = getStatusMeta(result.phase);
  const pathDisplay = diskPath === undefined ? '-' : diskPath === null ? 'null（已清除/未命中）' : diskPath;
  const hitState = diskPath === undefined ? '未检测' : diskPath === null ? '已清除 (null)' : '命中磁盘缓存';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            可离线使用内置 sample.png 写入本地测试缓存，或联网使用 prefetch 预取远程测试图。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「写入本地测试缓存」或「预取远程缓存」，确认 getCachePathAsync 命中磁盘路径。
          </Text>
          <Text style={styles.specText}>
            2. 点击「clearMemoryCache()」，验证返回 true 且磁盘缓存路径仍保留。
          </Text>
          <Text style={styles.specText}>
            3. 点击「clearDiskCache()」，验证返回 true 且复查 getCachePathAsync 返回 null。
          </Text>
          <Text style={styles.specText}>
            4. 再次写入缓存后点击「全部清理」，验证内存与磁盘缓存均清理成功。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 写入/预取后 getCachePathAsync 返回非空磁盘路径。</Text>
          <Text style={styles.specText}>• clearMemoryCache() 与 clearDiskCache() 均正常返回 true，无异常。</Text>
          <Text style={styles.specText}>• 清理磁盘缓存后，复查 getCachePathAsync 返回 null。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.statusBanner}>
          <Text style={styles.statusBannerTitle}>当前磁盘缓存状态：{hitState}</Text>
          <Text numberOfLines={2} style={styles.statusBannerSub}>
            Key: {activeKey}
          </Text>
        </View>

        <ActionRow>
          <ActionButton
            label="1a. 写入本地测试缓存"
            onPress={() => {
              void handleSeedLocal();
            }}
            tone="primary"
          />
          <ActionButton
            label="1b. 预取远程缓存"
            onPress={() => {
              void handleSeedRemote();
            }}
            tone="secondary"
          />
          <ActionButton
            label="复查磁盘路径"
            onPress={() => {
              void handleRecheck();
            }}
            tone="secondary"
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="clearMemoryCache()"
            onPress={() => {
              void handleClearMemory();
            }}
            tone="secondary"
          />
          <ActionButton
            label="clearDiskCache()"
            onPress={() => {
              void handleClearDisk();
            }}
            tone="danger"
          />
          <ActionButton
            label="全部清理"
            onPress={() => {
              void handleClearAll();
            }}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="测试 cacheKey" value={activeKey} />
        <DataRow label="clearMemoryCache 返回" value={memoryClearRes} />
        <DataRow label="clearDiskCache 返回" value={diskClearRes} />
        <DataRow label="磁盘缓存状态" value={hitState} />
        <DataRow label="磁盘缓存路径" value={pathDisplay} />
        <CaseResult state={result} expected="按本次操作核对缓存写入或清理回读；磁盘清理后目标路径应为 null。" />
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
  statusBanner: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    gap: 4,
    padding: 14,
  },
  statusBannerTitle: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  statusBannerSub: {
    color: '#4B5563',
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
