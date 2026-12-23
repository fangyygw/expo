import { CaseResult, type CaseResultState } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProgressEventData,
  type ImageSource,
} from 'expo-image';
import { useRef, useState } from 'react';
import { Image as RNImage, Platform, StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Field,
  Panel,
  Tag,
} from '@/src/ui';

type PresetKey = 'httpsString' | 'httpsObject' | 'httpObject' | 'invalid' | 'custom';

// Test an actual HTTP request without disabling App Transport Security. Metro
// already serves this asset over the developer's local network on iOS.
const metroImage = __DEV__ && Platform.OS === 'ios'
  ? RNImage.resolveAssetSource(samplePng)?.uri
  : undefined;
const localHttp = metroImage?.startsWith('http://') ? metroImage : undefined;

const PRESETS: Record<
  Exclude<PresetKey, 'custom'>,
  { label: string; sourceType: 'string' | 'ImageSource'; uri: string }
> = {
  httpsString: {
    label: 'HTTPS (string)',
    sourceType: 'string',
    uri: 'https://reactnative.dev/img/tiny_logo.png',
  },
  httpsObject: {
    label: 'HTTPS ({ uri })',
    sourceType: 'ImageSource',
    uri: 'https://picsum.photos/id/237/400/300',
  },
  httpObject: {
    label: 'HTTP 地址',
    sourceType: 'ImageSource',
    uri: localHttp ?? 'http://httpbin.org/image/png',
  },
  invalid: {
    label: '无效 URL (404)',
    sourceType: 'string',
    uri: 'https://reactnative.dev/img/not-found-404.png',
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '加载成功' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01002() {
  const [preset, setPreset] = useState<PresetKey>('httpsString');
  const [customUrl, setCustomUrl] = useState(PRESETS.httpsString.uri);
  const [activeUri, setActiveUri] = useState(PRESETS.httpsString.uri);
  const [sourceType, setSourceType] = useState<'string' | 'ImageSource'>('string');
  const [reloadKey, setReloadKey] = useState(0);
  const startTimeRef = useRef<number>(Date.now());
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    durationMs?: number;
    progress?: string;
  }>({});
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });

  const source: string | ImageSource = sourceType === 'string' ? activeUri : { uri: activeUri };

  const triggerLoad = (
    nextPreset: PresetKey,
    nextUri: string,
    nextType: 'string' | 'ImageSource'
  ) => {
    const trimmed = nextUri.trim();
    if (!/^https?:\/\/[^\s]+$/iu.test(trimmed)) {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: '请输入有效的 http:// 或 https:// 图片地址。',
      });
      return;
    }

    startTimeRef.current = Date.now();
    setPreset(nextPreset);
    setActiveUri(trimmed);
    setCustomUrl(trimmed);
    setSourceType(nextType);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `开始加载 (${nextType}): ${trimmed}`,
    });
  };

  const handleSelectPreset = (key: Exclude<PresetKey, 'custom'>) => {
    const item = PRESETS[key];
    triggerLoad(key, item.uri, item.sourceType);
  };

  const handleLoadStart = () => {
    startTimeRef.current = Date.now();
    setResult({
      phase: 'running',
      output: `onLoadStart -> ${activeUri}`,
    });
  };

  const handleProgress = (event: ImageProgressEventData) => {
    const progressText = event.total > 0
      ? `${event.loaded} / ${event.total} (${Math.round((event.loaded / event.total) * 100)}%)`
      : `${event.loaded} B`;
    setLoadInfo(prev => ({ ...prev, progress: progressText }));
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      durationMs,
    };
    setLoadInfo(prev => ({ ...prev, ...info }));
    setResult({
      phase: preset === 'invalid' || !(info.width > 0 && info.height > 0)
        || (preset === 'httpObject' && localHttp && (info.width !== 160 || info.height !== 96))
        ? 'error' : 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          sourceType,
          uri: event.source.url || activeUri,
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    const blocked = Platform.OS === 'ios' && activeUri.startsWith('http://')
      && /App Transport Security|NSURLErrorDomain.*-1022/.test(event.error);
    setLoadInfo(prev => ({ ...prev, durationMs }));
    setResult({
      phase: preset === 'invalid' ? 'success' : 'error',
      conditionUnmet: blocked,
      output: JSON.stringify(
        {
          event: 'onError',
          sourceType,
          uri: activeUri,
          durationMs,
          error: blocked ? 'iOS 网络安全策略阻止了此明文地址，请使用 HTTPS 或本地 Metro 地址。' : event.error,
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
            测试设备已连接网络，可正常访问公网或自定义的 http / https 图片地址。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察默认通过 string 传入 HTTPS URL 的加载效果。</Text>
          <Text style={styles.specText}>2. 点击「HTTPS ({'{ uri }'})」验证对象形式 ImageSource 加载远程图。</Text>
          <Text style={styles.specText}>3. 点击「HTTP 地址」或在输入框填写自定义 URL 后点击「加载输入 URL」。</Text>
          {Platform.OS === 'ios' && (
            <Text style={styles.specText}>
              {localHttp
                ? '本机使用 Metro 的 HTTP 图片，预期显示 160 × 96 的蓝橙样例。'
                : '若 iOS 安全策略限制公网 HTTP，请使用 HTTPS 或本地 Metro 地址。'}
            </Text>
          )}
          <Text style={styles.specText}>4. 点击「无效 URL (404)」验证失败回调处理。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 有效的 http / https 图片正常显示，string 与 {'{ uri }'} 形式均生效。</Text>
          <Text style={styles.specText}>• 加载成功时底部 Result 展示 onLoad 宽高、cacheType 与耗时。</Text>
          <Text style={styles.specText}>• 无效地址不闪退，触发 onError 并展示具体错误信息。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${activeUri}-${sourceType}-${reloadKey}`}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            onLoadStart={handleLoadStart}
            onProgress={handleProgress}
            source={source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label={PRESETS.httpsString.label}
            onPress={() => handleSelectPreset('httpsString')}
            tone={preset === 'httpsString' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={PRESETS.httpsObject.label}
            onPress={() => handleSelectPreset('httpsObject')}
            tone={preset === 'httpsObject' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={PRESETS.httpObject.label}
            onPress={() => handleSelectPreset('httpObject')}
            tone={preset === 'httpObject' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={PRESETS.invalid.label}
            onPress={() => handleSelectPreset('invalid')}
            tone={preset === 'invalid' ? 'danger' : 'secondary'}
          />
        </ActionRow>

        <Field
          label="自定义远程 URL（http / https）"
          onChangeText={setCustomUrl}
          placeholder="https://example.com/image.png"
          value={customUrl}
        />

        <ActionRow>
          <ActionButton
            label="加载输入 URL"
            onPress={() => triggerLoad('custom', customUrl, 'ImageSource')}
            tone={preset === 'custom' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新加载当前地址"
            onPress={() => triggerLoad(preset, activeUri, sourceType)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="传参形式" value={sourceType === 'string' ? 'string' : 'ImageSource ({ uri })'} />
        <DataRow label="当前 URL" value={activeUri} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <DataRow label="下载进度" value={loadInfo.progress ?? '-'} />
        <DataRow label="耗时" value={loadInfo.durationMs !== undefined ? `${loadInfo.durationMs} ms` : '-'} />
        <CaseResult state={result} expected="人工确认有效 URL 显示正确图片；404 样例应触发 onError。" manual />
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
