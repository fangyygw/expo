import { CaseResult, type CaseResultState } from '@/src/registry';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { Image, type ImageErrorEventData, type ImageLoadEventData } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  DataRow,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

type PathMode = 'fileUri' | 'absolutePath';

const SANDBOX_FILE_NAME = 'expo-image-f01006-sample.png';

function sandboxSource(uri: string, mode: PathMode): string {
  // Harmony file URIs include the bundle name as the authority.
  return mode === 'fileUri' ? uri : decodeURIComponent(uri.replace(/^file:\/\/[^/]*/, ''));
}

function getStatusMeta(result: CaseResultState): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (result.conditionUnmet) return { tone: 'neutral', text: '条件不满足' };
  if (result.phase === 'success') return { tone: 'success', text: '沙箱文件加载成功' };
  if (result.phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (result.phase === 'running') return { tone: 'signal', text: '准备 / 加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01006() {
  const [pathMode, setPathMode] = useState<PathMode>('fileUri');
  const [sandboxFileUri, setSandboxFileUri] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    url?: string;
  }>({});
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });

  const prepareSandboxFile = useCallback(async (nextMode: PathMode) => {
    setPathMode(nextMode);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: '正在将 sample.png 写入应用沙箱缓存目录...',
    });

    try {
      const assets = await Asset.loadAsync(samplePng);
      const asset = assets[0];
      const localUri = asset?.localUri;
      if (!localUri) {
        throw new Error('Asset.loadAsync 未返回有效的 localUri');
      }

      const sourceFile = new File(localUri);
      const bytes = await sourceFile.bytes();
      const targetFile = new File(Paths.cache, SANDBOX_FILE_NAME);
      targetFile.create({ intermediates: true, overwrite: true });
      targetFile.write(bytes);

      const resolvedUri = targetFile.uri;
      setSandboxFileUri(resolvedUri);
      setFileSize(targetFile.size);
      setReloadKey(n => n + 1);

      const activeTarget = sandboxSource(resolvedUri, nextMode);

      setResult({
        phase: 'running',
        output: `沙箱文件已写入 (${targetFile.size} B)，开始加载: ${activeTarget}`,
      });
    } catch (error) {
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    }
  }, []);

  useEffect(() => {
    void prepareSandboxFile('fileUri');
    return () => {
      try {
        const tempFile = new File(Paths.cache, SANDBOX_FILE_NAME);
        if (tempFile.exists) {
          tempFile.delete();
        }
      } catch {
        // Ignore cleanup failures on unmount.
      }
    };
  }, [prepareSandboxFile]);

  const activeUri = sandboxFileUri ? sandboxSource(sandboxFileUri, pathMode) : null;
  const previewUri =
    Platform.OS === 'android' && pathMode === 'absolutePath' ? sandboxFileUri : activeUri;

  const handleSwitchMode = (nextMode: PathMode) => {
    if (!sandboxFileUri) {
      void prepareSandboxFile(nextMode);
      return;
    }
    setPathMode(nextMode);
    const target = sandboxSource(sandboxFileUri, nextMode);
    if (Platform.OS === 'android' && nextMode === 'absolutePath') {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: JSON.stringify(
          {
            pathMode: 'absolutePath',
            candidatePath: target,
            platform: 'android',
            note: 'Android 上游 SourceMap.kt 将无协议前缀字符串按 res/drawable 资源名解析，本地沙箱文件必须使用 file:// URI；HarmonyOS 与 iOS 支持 /... 绝对路径。',
          },
          null,
          2
        ),
      });
      return;
    }
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `切换路径格式为 ${nextMode === 'fileUri' ? 'file:// URI' : '绝对路径 (/...)'} -> ${target}`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      url: event.source.url,
    };
    setLoadInfo(info);
    setResult({
      phase: fileSize && fileSize > 0 && info.width === 160 && info.height === 96 ? 'success' : 'error',
      output: JSON.stringify(
        {
          event: 'onLoad',
          pathMode,
          inputUri: activeUri,
          sandboxFileUri,
          fileSize,
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    if (Platform.OS === 'android' && pathMode === 'absolutePath') {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: JSON.stringify(
          {
            event: 'onError',
            pathMode,
            inputUri: activeUri,
            note: 'Android 上游原生将无协议前缀的字符串按 drawable 资源名解析，沙箱文件需使用 file:// URI；HarmonyOS 与 iOS 支持 /... 绝对路径。',
            error: event.error,
          },
          null,
          2
        ),
      });
      return;
    }
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          pathMode,
          inputUri: activeUri,
          error: event.error,
        },
        null,
        2
      ),
    });
  };

  const status = getStatusMeta(result);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            应用可读写 Paths.cache 沙箱缓存目录，并内置静态资源 assets/image/sample.png。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面自动通过 expo-asset 与 expo-file-system 将 sample.png 写入沙箱缓存目录。</Text>
          <Text style={styles.specText}>2. 观察默认「file:// 沙箱 URI」格式加载本地图片。</Text>
          <Text style={styles.specText}>3. 点击「/... 绝对路径 (iOS/Harmony)」，验证非 file:// 裸绝对路径的跨平台表现。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 沙箱缓存文件写入成功且文件字节数大于 0。</Text>
          <Text style={styles.specText}>• file:// URI 在三端均应显示同一张 160 × 96 的样例图；/... 绝对路径在 HarmonyOS 与 iOS 上支持（Android 上游要求使用 file:// 协议，返回「条件不满足」且保留当前 file:// 预览）。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${previewUri ?? 'empty'}-${reloadKey}`}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={previewUri ? { uri: previewUri } : null}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="file:// 沙箱 URI 加载"
            onPress={() => handleSwitchMode('fileUri')}
            tone={pathMode === 'fileUri' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="/... 绝对路径 (iOS/Harmony)"
            onPress={() => handleSwitchMode('absolutePath')}
            tone={pathMode === 'absolutePath' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新写入沙箱文件"
            onPress={() => {
              void prepareSandboxFile(pathMode);
            }}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow
          label="加载路径格式"
          value={pathMode === 'fileUri' ? 'file:// 沙箱 URI' : '/... 绝对路径'}
        />
        <DataRow label="文件大小" value={fileSize !== null ? `${fileSize} bytes` : '-'} />
        <DataRow label="传入 source.uri" value={activeUri ?? '-'} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <CaseResult state={result} expected="核对沙箱文件字节数，并确认 file:// URI 与绝对路径均可显示样例。" manual />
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
