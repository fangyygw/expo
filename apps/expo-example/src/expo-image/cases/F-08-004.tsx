import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageLoadOptions,
  type ImageRef,
} from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  formatError,
  Panel,
  Tag,
} from '@/src/ui';

type SourceKey = 'sample' | 'appIcon' | 'remote';

const SOURCES: Record<SourceKey, { label: string; source: number | string }> = {
  sample: { label: 'sample.png (160×96)', source: samplePng },
  appIcon: { label: 'app-icon.png (1024×1024)', source: appIconPng },
  remote: { label: '远程图 (RN Logo)', source: 'https://reactnative.dev/img/tiny_logo.png' },
};

function getStatusMeta(phase: AsyncResultState['phase'], hasRef: boolean): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'error') return { tone: 'danger', text: '执行失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  if (hasRef) return { tone: 'success', text: '持有活动 ImageRef' };
  if (phase === 'success') return { tone: 'neutral', text: '已释放 / 空引用' };
  return { tone: 'neutral', text: '未加载' };
}

export default function F08004() {
  const [sourceKey, setSourceKey] = useState<SourceKey>('appIcon');
  const [limitWidth, setLimitWidth] = useState(true);
  const [imageRef, setImageRef] = useState<ImageRef | null>(null);
  const [renderKey, setRenderKey] = useState(0);
  const [cacheClearCount, setCacheClearCount] = useState(0);
  const [releaseCount, setReleaseCount] = useState(0);
  const [result, setResult] = useState<AsyncResultState>({ phase: 'idle' });

  const activeRef = useRef<ImageRef | null>(null);

  useEffect(() => {
    return () => {
      activeRef.current?.release();
      activeRef.current = null;
    };
  }, []);

  const current = SOURCES[sourceKey];

  const handleLoadAsync = async () => {
    const options: ImageLoadOptions | undefined = limitWidth
      ? { maxWidth: 200 }
      : undefined;

    setResult({
      phase: 'running',
      output: `正在调用 Image.loadAsync(${current.label}, ${JSON.stringify(options ?? {})})...`,
    });

    try {
      const loaded = await Image.loadAsync(current.source, options);
      if (activeRef.current && activeRef.current !== loaded) {
        activeRef.current.release();
      }
      activeRef.current = loaded;
      setImageRef(loaded);
      setRenderKey(n => n + 1);
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'Image.loadAsync()',
            source: current.label,
            options: options ?? null,
            imageRef: {
              width: loaded.width,
              height: loaded.height,
              scale: loaded.scale,
              mediaType: loaded.mediaType,
              isAnimated: loaded.isAnimated ?? false,
              nativeRefType: loaded.nativeRefType,
            },
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleClearCaches = async () => {
    setResult({
      phase: 'running',
      output: '正在调用 Image.clearMemoryCache() 与 Image.clearDiskCache()...',
    });

    try {
      const [memoryCleared, diskCleared] = await Promise.all([
        Image.clearMemoryCache(),
        Image.clearDiskCache(),
      ]);
      const nextCount = cacheClearCount + 1;
      setCacheClearCount(nextCount);
      setRenderKey(n => n + 1);

      const currentRef = activeRef.current;
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'clearCachesAndVerifyKeepAlive',
            memoryCleared,
            diskCleared,
            cacheClearCount: nextCount,
            activeRefStillHeld: currentRef !== null,
            activeRefSize: currentRef
              ? `${currentRef.width} × ${currentRef.height}`
              : null,
            note: currentRef
              ? '已强制重挂载 <Image source={imageRef} />，请确认预览画面仍正常显示'
              : '当前未持有活动 ImageRef，可先点击 Image.loadAsync() 加载后再验证保活',
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleRelease = () => {
    const currentRef = activeRef.current;
    if (!currentRef) {
      setResult({
        phase: 'error',
        output: '当前没有可释放的活动 ImageRef。',
      });
      return;
    }

    try {
      currentRef.release();
      activeRef.current = null;
      setImageRef(null);
      const nextReleases = releaseCount + 1;
      setReleaseCount(nextReleases);
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'imageRef.release()',
            released: true,
            releaseCount: nextReleases,
            previewCleared: true,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const status = getStatusMeta(result.phase, imageRef !== null);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            本地静态资源可离线验证；选择「远程图」需要设备具备网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 选择图片来源与是否启用 maxWidth: 200，点击「调用 Image.loadAsync()」获取 ImageRef 并渲染。</Text>
          <Text style={styles.specText}>2. 点击「清理内存+磁盘缓存」，触发缓存清理并重新挂载预览组件，验证活动 ImageRef 仍保活可渲染。</Text>
          <Text style={styles.specText}>3. 点击「调用 release()」手动释放原生引用并清空预览区域。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• Image.loadAsync() 成功返回 ImageRef 并立即渲染到 {'<Image>'}。</Text>
          <Text style={styles.specText}>• 清理内存与磁盘缓存后，未释放的活动 ImageRef 仍可正常渲染，不出现空白或报错。</Text>
          <Text style={styles.specText}>• 调用 release() 后引用安全释放且预览清空，无崩溃。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          {imageRef
            ? (
                <Image
                  key={`ref-preview-${renderKey}`}
                  contentFit="contain"
                  source={imageRef}
                  style={styles.previewImage}
                />
              )
            : <Text style={styles.emptyText}>预览为空（请点击 Image.loadAsync() 加载）</Text>}
        </View>

        <Text style={styles.groupLabel}>静态加载源与选项</Text>
        <ActionRow>
          <ActionButton
            label="app-icon.png"
            onPress={() => setSourceKey('appIcon')}
            tone={sourceKey === 'appIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="sample.png"
            onPress={() => setSourceKey('sample')}
            tone={sourceKey === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="远程图"
            onPress={() => setSourceKey('remote')}
            tone={sourceKey === 'remote' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={limitWidth ? 'maxWidth: 200 (开)' : 'maxWidth: 不限'}
            onPress={() => setLimitWidth(prev => !prev)}
            tone="secondary"
          />
        </ActionRow>

        <Text style={styles.groupLabel}>生命周期操作</Text>
        <ActionRow>
          <ActionButton
            label="调用 Image.loadAsync()"
            onPress={() => {
              void handleLoadAsync();
            }}
            tone="primary"
          />
          <ActionButton
            label="清理内存+磁盘缓存"
            onPress={() => {
              void handleClearCaches();
            }}
            tone="secondary"
          />
          <ActionButton
            disabled={!imageRef}
            label="调用 release()"
            onPress={handleRelease}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="活动 ImageRef" value={imageRef ? `有效 (${imageRef.nativeRefType})` : 'null'} />
        <DataRow
          label="ImageRef 尺寸"
          value={imageRef ? `${imageRef.width} × ${imageRef.height} (scale=${imageRef.scale})` : '-'}
        />
        <DataRow label="清理缓存次数" value={String(cacheClearCount)} />
        <DataRow label="手动释放次数" value={String(releaseCount)} />
        <CaseResult state={result} expected="核对引用加载与释放，人工确认清缓存后活动引用仍能显示。" manual />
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
  emptyText: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
  },
  groupLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
