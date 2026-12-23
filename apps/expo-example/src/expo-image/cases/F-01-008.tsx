import { CaseResult } from '@/src/registry';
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
  Panel,
  Tag,
} from '@/src/ui';

type HashMode = 'blurhashDefault' | 'blurhash64' | 'thumbhash';

const SAMPLE_BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';
const SAMPLE_THUMBHASH = '1QcSHQRnh493V4dIh4eXh1h4kJUI';

const HASH_PRESETS: Record<
  HashMode,
  {
    decodeHint: string;
    hashValue: string;
    label: string;
    source: ImageSource;
  }
> = {
  blurhashDefault: {
    decodeHint: '默认（16 × 16）',
    hashValue: SAMPLE_BLURHASH,
    label: 'BlurHash（默认尺寸）',
    source: { blurhash: SAMPLE_BLURHASH },
  },
  blurhash64: {
    decodeHint: '指定 64 × 64',
    hashValue: SAMPLE_BLURHASH,
    label: 'BlurHash（64×64）',
    source: {
      blurhash: SAMPLE_BLURHASH,
      cacheKey: 'f01008-blurhash-64x64',
      height: 64,
      width: 64,
    },
  },
  thumbhash: {
    decodeHint: 'ThumbHash 自动比例',
    hashValue: SAMPLE_THUMBHASH,
    label: 'ThumbHash',
    source: { thumbhash: SAMPLE_THUMBHASH },
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '哈希解码渲染成功' };
  if (phase === 'error') return { tone: 'danger', text: '解码失败' };
  if (phase === 'running') return { tone: 'signal', text: '解码中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01008() {
  const [mode, setMode] = useState<HashMode>('blurhashDefault');
  const [reloadKey, setReloadKey] = useState(0);
  const [displayCount, setDisplayCount] = useState(0);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    url?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const current = HASH_PRESETS[mode];

  const handleSelect = (nextMode: HashMode) => {
    setMode(nextMode);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `开始解码渲染 ${HASH_PRESETS[nextMode].label}: ${JSON.stringify(HASH_PRESETS[nextMode].source)}`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      url: event.source.url,
    };
    const size = mode === 'blurhashDefault' ? 16 : mode === 'blurhash64' ? 64 : null;
    const validSize = size === null
      ? info.width > 0 && info.height > 0
      : info.width === size && info.height === size;
    setLoadInfo(info);
    setResult({
      phase: validSize ? 'success' : 'error',
      output: JSON.stringify(
        {
          event: 'onLoad',
          validSize,
          mode,
          sourceProp: current.source,
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleDisplay = () => {
    setDisplayCount(n => n + 1);
  };

  const handleError = (event: ImageErrorEventData) => {
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          mode,
          sourceProp: current.source,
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
            使用内置 BlurHash 与 ThumbHash 字符串直接作为 Image 的 source，无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察默认 BlurHash（未指定宽高，默认 16×16）的模糊渐变图渲染。</Text>
          <Text style={styles.specText}>2. 点击「BlurHash（64×64）」对比显式传入 width/height 后的解码尺寸与细腻度。</Text>
          <Text style={styles.specText}>3. 点击「ThumbHash」验证 source={'{ thumbhash }'} 直接作为主图源正常解码展示。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 三种哈希源均可在预览区直接渲染平滑模糊图像，无闪退或报错。</Text>
          <Text style={styles.specText}>• BlurHash（64×64）的解码输出宽高与默认 16×16 有明确区分，ThumbHash 正常显示。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${mode}-${reloadKey}`}
            contentFit="cover"
            onDisplay={handleDisplay}
            onError={handleError}
            onLoad={handleLoad}
            source={current.source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label={HASH_PRESETS.blurhashDefault.label}
            onPress={() => handleSelect('blurhashDefault')}
            tone={mode === 'blurhashDefault' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={HASH_PRESETS.blurhash64.label}
            onPress={() => handleSelect('blurhash64')}
            tone={mode === 'blurhash64' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={HASH_PRESETS.thumbhash.label}
            onPress={() => handleSelect('thumbhash')}
            tone={mode === 'thumbhash' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新解码"
            onPress={() => handleSelect(mode)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前哈希模式" value={current.label} />
        <DataRow label="哈希字符串" value={current.hashValue} />
        <DataRow label="解码尺寸配置" value={current.decodeHint} />
        <DataRow
          label="onLoad 返回尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="onDisplay 次数" value={String(displayCount)} />
        <CaseResult state={result} expected="人工确认各哈希源都能回显，并核对 BlurHash 尺寸差异。" manual />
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
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
