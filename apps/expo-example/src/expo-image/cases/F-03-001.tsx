import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageContentFit,
  type ImageErrorEventData,
  type ImageLoadEventData,
} from 'expo-image';
import { useState } from 'react';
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

type AssetKey = 'sample' | 'appIcon';

const ASSET_MAP: Record<AssetKey, { desc: string; label: string; source: number }> = {
  sample: {
    desc: '160×96 小尺寸横图',
    label: 'sample.png (小图)',
    source: samplePng,
  },
  appIcon: {
    desc: '1024×1024 高清方图',
    label: 'app-icon.png (大图)',
    source: appIconPng,
  },
};

const CONTENT_FIT_OPTIONS: { desc: string; value: ImageContentFit }[] = [
  { desc: '等比缩放填满容器，超出部分裁剪', value: 'cover' },
  { desc: '等比完整显示在容器内，可能有留白', value: 'contain' },
  { desc: '拉伸填满容器，不保持宽高比', value: 'fill' },
  { desc: '不缩放原尺寸居中显示', value: 'none' },
  { desc: '取 none 与 contain 中较小者显示', value: 'scale-down' },
];

const CONTENT_FIT_DESC: Record<ImageContentFit, string> = {
  'contain': '等比完整显示在容器内，可能有留白',
  'cover': '等比缩放填满容器，超出部分裁剪',
  'fill': '拉伸填满容器，不保持宽高比',
  'none': '不缩放原尺寸居中显示',
  'scale-down': '取 none 与 contain 中较小者显示',
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '已应用' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03001() {
  const [contentFit, setContentFit] = useState<ImageContentFit>('cover');
  const [assetKey, setAssetKey] = useState<AssetKey>('sample');
  const [loadInfo, setLoadInfo] = useState<{
    cacheType?: string;
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentAsset = ASSET_MAP[assetKey];

  const handleSelectFit = (nextFit: ImageContentFit) => {
    setContentFit(nextFit);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'setContentFit',
          asset: currentAsset.label,
          contentFit: nextFit,
          description: CONTENT_FIT_DESC[nextFit],
          loadedSize: loadInfo.width && loadInfo.height
            ? `${loadInfo.width} × ${loadInfo.height}`
            : '-',
        },
        null,
        2
      ),
    });
  };

  const handleSelectAsset = (nextAsset: AssetKey) => {
    setAssetKey(nextAsset);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `切换图片为 ${ASSET_MAP[nextAsset].label}，当前 contentFit="${contentFit}"`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      cacheType: event.cacheType,
      height: event.source.height,
      width: event.source.width,
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          asset: currentAsset.label,
          contentFit,
          event: 'onLoad',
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
          asset: currentAsset.label,
          contentFit,
          error: event.error,
          event: 'onError',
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
            已内置不同尺寸静态资源：sample.png（160×96 小尺寸横图）与 app-icon.png（1024×1024 高清方图）。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 在固定比例预览框中依次切换 cover / contain / fill / none / scale-down 五种 contentFit 模式。
          </Text>
          <Text style={styles.specText}>
            2. 切换 sample.png（小于容器）与 app-icon.png（大于容器），重点对比 none 与 scale-down 的差异。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • cover 等比铺满并裁剪；contain 等比完整显示；fill 拉伸铺满；none 保持原始像素不缩放。
          </Text>
          <Text style={styles.specText}>
            • scale-down 对小图（sample.png）表现为 none（不放大），对大图（app-icon.png）表现为 contain（等比缩小）。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <View style={styles.imageFrame}>
            <Image
              contentFit={contentFit}
              onError={handleError}
              onLoad={handleLoad}
              source={currentAsset.source}
              style={styles.previewImage}
            />
          </View>
          <Text style={styles.caption}>
            虚线框为 Image 容器边界（宽 100% × 高 180） · {CONTENT_FIT_DESC[contentFit]}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>contentFit 模式</Text>
        <ActionRow>
          {CONTENT_FIT_OPTIONS.map(option => (
            <ActionButton
              key={option.value}
              label={option.value}
              onPress={() => handleSelectFit(option.value)}
              tone={contentFit === option.value ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>对比图片源</Text>
        <ActionRow>
          <ActionButton
            label={ASSET_MAP.sample.label}
            onPress={() => handleSelectAsset('sample')}
            tone={assetKey === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={ASSET_MAP.appIcon.label}
            onPress={() => handleSelectAsset('appIcon')}
            tone={assetKey === 'appIcon' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="contentFit" value={contentFit} />
        <DataRow label="模式说明" value={CONTENT_FIT_DESC[contentFit]} />
        <DataRow label="当前图片" value={`${currentAsset.label}（${currentAsset.desc}）`} />
        <DataRow
          label="原始尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <CaseResult state={result} expected="人工对比五种 contentFit 的缩放、裁剪和留白。" manual />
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
    gap: 8,
  },
  imageFrame: {
    backgroundColor: '#E5E7EB',
    borderColor: '#64748B',
    borderRadius: 10,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    height: 180,
    overflow: 'hidden',
    width: '100%',
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  caption: {
    color: '#6B7280',
    fontSize: 12,
    lineHeight: 18,
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
});
