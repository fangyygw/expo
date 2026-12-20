import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageDecodeFormat,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageSource,
} from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type SourceKey = 'appIcon' | 'remoteLarge' | 'sample';

const SOURCE_MAP: Record<
  SourceKey,
  { desc: string; label: string; source: number | ImageSource }
> = {
  appIcon: {
    desc: '本地 1024×1024 高分辨率 PNG',
    label: 'app-icon.png (1024×1024)',
    source: appIconPng,
  },
  remoteLarge: {
    desc: '远程 2000×1500 高分辨率大图（需联网）',
    label: '远程大图 (2000×1500)',
    source: { uri: 'https://picsum.photos/id/1018/2000/1500' },
  },
  sample: {
    desc: '本地 160×96 透明通道 PNG',
    label: 'sample.png (160×96)',
    source: samplePng,
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '解码完成' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '解码加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03007() {
  const [sourceKey, setSourceKey] = useState<SourceKey>('appIcon');
  const [allowDownscaling, setAllowDownscaling] = useState<boolean>(true);
  const [decodeFormat, setDecodeFormat] = useState<ImageDecodeFormat>('argb');
  const [reloadKey, setReloadKey] = useState<number>(0);
  const startTimeRef = useRef<number>(Date.now());
  const [loadInfo, setLoadInfo] = useState<{
    cacheType?: string;
    durationMs?: number;
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentSource = SOURCE_MAP[sourceKey];

  const triggerReload = (
    nextSource: SourceKey,
    nextDownscaling: boolean,
    nextFormat: ImageDecodeFormat
  ) => {
    startTimeRef.current = Date.now();
    setSourceKey(nextSource);
    setAllowDownscaling(nextDownscaling);
    setDecodeFormat(nextFormat);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `重新加载 ${SOURCE_MAP[nextSource].label} `
        + `(allowDownscaling=${String(nextDownscaling)}, decodeFormat="${nextFormat}")`,
    });
  };

  const handleLoadStart = () => {
    startTimeRef.current = Date.now();
    setResult({
      phase: 'running',
      output: `onLoadStart -> ${currentSource.label} | `
        + `allowDownscaling=${String(allowDownscaling)} | decodeFormat=${decodeFormat}`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    const info = {
      cacheType: event.cacheType,
      durationMs,
      height: event.source.height,
      width: event.source.width,
    };
    const valid = info.width > 0 && info.height > 0;
    setLoadInfo(info);
    setResult({
      phase: valid ? 'success' : 'error',
      output: JSON.stringify(
        {
          allowDownscaling,
          decodeFormat,
          event: 'onLoad',
          source: currentSource.label,
          note: 'decodeFormat 为 Android 专属建议项，HarmonyOS / iOS 端安全忽略并正常解码显示。',
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    setLoadInfo(prev => ({ ...prev, durationMs }));
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          allowDownscaling,
          decodeFormat,
          durationMs,
          error: event.error,
          event: 'onError',
          source: currentSource.label,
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
            内置高分辨率资源 app-icon.png（1024×1024）；如需测试远程 2000×1500 大图请保持设备联网。
            预览容器尺寸 160×160（小于原图），使用 contentFit=&quot;contain&quot;。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 切换 allowDownscaling 为 true / false，触发重新解码并对比渲染清晰度与 onLoad 回调。
          </Text>
          <Text style={styles.specText}>
            2. 切换 decodeFormat 为 argb（32 位含透明通道）与 rgb（16 位省内存），观察透明边缘与色彩表现。
          </Text>
          <Text style={styles.specText}>
            3. 切换「远程大图 (2000×1500)」或点击「强制重新解码」，确认均能稳定触发 onLoad 且无崩溃。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • allowDownscaling 与 decodeFormat 四种组合均可正常加载显示，无 OOM 或花屏。
          </Text>
          <Text style={styles.specText}>
            • 说明：decodeFormat 为 Android 专属解码格式提示（@platform android），HarmonyOS 端安全忽略该参数且画面与回调均正常。
          </Text>
          <Text style={styles.specText}>
            • 底部 Result 准确回传 onLoad 的 width / height（均大于 0）、cacheType 及本次加载耗时。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <View style={styles.smallContainer}>
            <Image
              key={`${sourceKey}-${String(allowDownscaling)}-${decodeFormat}-${reloadKey}`}
              allowDownscaling={allowDownscaling}
              cachePolicy="none"
              contentFit="contain"
              decodeFormat={decodeFormat}
              onError={handleError}
              onLoad={handleLoad}
              onLoadStart={handleLoadStart}
              source={currentSource.source}
              style={styles.previewImage}
            />
          </View>
          <Text style={styles.caption}>
            容器尺寸 160×160 · allowDownscaling={String(allowDownscaling)} · decodeFormat=&quot;{decodeFormat}&quot;
          </Text>
        </View>

        <Text style={styles.sectionLabel}>allowDownscaling（下采样开关）</Text>
        <ActionRow>
          <ActionButton
            label="allowDownscaling: true"
            onPress={() => triggerReload(sourceKey, true, decodeFormat)}
            tone={allowDownscaling ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="allowDownscaling: false"
            onPress={() => triggerReload(sourceKey, false, decodeFormat)}
            tone={!allowDownscaling ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>decodeFormat（解码位深）</Text>
        <ActionRow>
          <ActionButton
            label="decodeFormat: argb"
            onPress={() => triggerReload(sourceKey, allowDownscaling, 'argb')}
            tone={decodeFormat === 'argb' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="decodeFormat: rgb"
            onPress={() => triggerReload(sourceKey, allowDownscaling, 'rgb')}
            tone={decodeFormat === 'rgb' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>图片源与重新解码</Text>
        <ActionRow>
          <ActionButton
            label={SOURCE_MAP.appIcon.label}
            onPress={() => triggerReload('appIcon', allowDownscaling, decodeFormat)}
            tone={sourceKey === 'appIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={SOURCE_MAP.remoteLarge.label}
            onPress={() => triggerReload('remoteLarge', allowDownscaling, decodeFormat)}
            tone={sourceKey === 'remoteLarge' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={SOURCE_MAP.sample.label}
            onPress={() => triggerReload('sample', allowDownscaling, decodeFormat)}
            tone={sourceKey === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="强制重新解码"
            onPress={() => triggerReload(sourceKey, allowDownscaling, decodeFormat)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="allowDownscaling" value={String(allowDownscaling)} />
        <DataRow label="decodeFormat" value={decodeFormat} />
        <DataRow label="当前图片源" value={`${currentSource.label}（${currentSource.desc}）`} />
        <DataRow
          label="onLoad 尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <DataRow
          label="加载耗时"
          value={loadInfo.durationMs !== undefined ? `${loadInfo.durationMs} ms` : '-'}
        />
        <CaseResult state={result} expected="核对加载元数据，并人工确认各解码配置画面正常。" manual />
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
    gap: 10,
    padding: 16,
  },
  smallContainer: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
    borderRadius: 8,
    borderWidth: 1,
    height: 160,
    overflow: 'hidden',
    width: 160,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  caption: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
});
