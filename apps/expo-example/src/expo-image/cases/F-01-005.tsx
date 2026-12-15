import { CaseResult } from '@/src/registry';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Image, type ImageErrorEventData, type ImageLoadEventData } from 'expo-image';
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

type DataUriMode = 'inlineBuiltIn' | 'dynamicSample';

const INLINE_PNG_DATA_URI
  = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAATElEQVR4nO3OsQ0AIAwDwUzAFkzGbAyHGCJskBTIcvOFy5cv5rpZbexT7rcPAAAA2AHqg64HAACAH6A+6HoAAAD4AeqDrgcAAIAd8ABIsBqXb5YB7gAAAABJRU5ErkJggg==';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: 'Data URI 加载成功' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '转换 / 加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01005() {
  const [mode, setMode] = useState<DataUriMode>('inlineBuiltIn');
  const [dataUri, setDataUri] = useState<string>(INLINE_PNG_DATA_URI);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    urlPrefix?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const handleUseBuiltIn = () => {
    setMode('inlineBuiltIn');
    setDataUri(INLINE_PNG_DATA_URI);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `开始加载内置 32×32 PNG Data URI (length=${INLINE_PNG_DATA_URI.length})`,
    });
  };

  const handleConvertSample = async () => {
    setMode('dynamicSample');
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: '正在通过 expo-asset + expo-file-system File.base64() 读取 sample.png...',
    });
    try {
      const assets = await Asset.loadAsync(samplePng);
      const asset = assets[0];
      const localUri = asset?.localUri;
      if (!localUri) {
        throw new Error('Asset.loadAsync 未返回有效的 localUri');
      }
      const file = new File(localUri);
      const base64 = await file.base64();
      const nextDataUri = `data:image/png;base64,${base64}`;
      setDataUri(nextDataUri);
      setReloadKey(n => n + 1);
      setResult({
        phase: 'running',
        output: `已转换 sample.png 为 Data URI (base64Length=${base64.length})，等待 <Image> 解码渲染...`,
      });
    } catch (error) {
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    }
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      urlPrefix: event.source.url.slice(0, 48),
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          mode,
          dataUriLength: dataUri.length,
          dataUriPreview: `${dataUri.slice(0, 64)}...`,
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
          mode,
          dataUriLength: dataUri.length,
          error: event.error,
        },
        null,
        2
      ),
    });
  };

  const status = getStatusMeta(result.phase);
  const base64Part = dataUri.split(',')[1] ?? '';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置 32×32 内联 PNG Data URI 以及静态资源 assets/image/sample.png，无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察内置 data:image/png;base64,... 棋盘格图片的渲染效果。</Text>
          <Text style={styles.specText}>2. 点击「动态转换 sample.png 为 Data URI」，经 expo-asset 与 File.base64() 生成内联图片并加载。</Text>
          <Text style={styles.specText}>3. 点击「内置 PNG Data URI」来回切换，确认 onLoad 返回正确尺寸。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 内置 PNG Data URI 正常显示 32×32 蓝青色棋盘格图像。</Text>
          <Text style={styles.specText}>• 动态转换的 sample.png Data URI 正常显示且宽高大于 0，无解码报错。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${mode}-${reloadKey}`}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={{ uri: dataUri }}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="内置 PNG Data URI"
            onPress={handleUseBuiltIn}
            tone={mode === 'inlineBuiltIn' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="动态转换 sample.png 为 Data URI"
            onPress={() => {
              void handleConvertSample();
            }}
            tone={mode === 'dynamicSample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新加载"
            onPress={() => setReloadKey(n => n + 1)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow
          label="当前来源"
          value={mode === 'inlineBuiltIn' ? '内置内联 PNG Data URI' : 'sample.png -> File.base64()'}
        />
        <DataRow label="Data URI 前缀" value={`${dataUri.slice(0, 36)}...`} />
        <DataRow label="Base64 字符长度" value={String(base64Part.length)} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <CaseResult state={result} expected="人工确认内联与动态生成的 Data URI 均显示对应 PNG。" manual />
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
