import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageContentFit,
  type ImageContentPositionString,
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
type FitMode = Extract<ImageContentFit, 'none' | 'contain'>;

const POSITION_OPTIONS: ImageContentPositionString[] = [
  'center',
  'top',
  'bottom',
  'left',
  'right',
  'top left',
  'top right',
  'bottom left',
  'bottom right',
];

const ASSET_MAP: Record<AssetKey, { label: string; source: number }> = {
  sample: { label: 'sample.png (160×96)', source: samplePng },
  appIcon: { label: 'app-icon.png (1024×1024)', source: appIconPng },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '已定位' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03002() {
  const [position, setPosition] = useState<ImageContentPositionString>('center');
  const [contentFit, setContentFit] = useState<FitMode>('none');
  const [assetKey, setAssetKey] = useState<AssetKey>('sample');
  const [loadInfo, setLoadInfo] = useState<{
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentAsset = ASSET_MAP[assetKey];

  const handleSelectPosition = (nextPos: ImageContentPositionString) => {
    setPosition(nextPos);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'setContentPosition',
          asset: currentAsset.label,
          contentFit,
          contentPosition: nextPos,
        },
        null,
        2
      ),
    });
  };

  const handleSelectFit = (nextFit: FitMode) => {
    setContentFit(nextFit);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'setContentFit',
          asset: currentAsset.label,
          contentFit: nextFit,
          contentPosition: position,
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
      output: `切换图片为 ${ASSET_MAP[nextAsset].label}，contentPosition="${position}"`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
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
          contentPosition: position,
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
          contentFit,
          contentPosition: position,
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
            使用内置 sample.png（160×96）或 app-icon.png，在较大容器中搭配 contentFit=&quot;none&quot; / &quot;contain&quot; 观察偏移。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 保持默认 contentFit=&quot;none&quot; 与 sample.png，依次点击 9 种字符串定位（center、top、bottom、left、right 及四角组合）。
          </Text>
          <Text style={styles.specText}>
            2. 切换 contentFit=&quot;contain&quot; 并尝试 app-icon.png，验证等比留白场景下的位置偏移。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 图片在虚线容器内按所选方位精准对齐（如 top left 贴紧左上角，bottom right 贴紧右下角）。
          </Text>
          <Text style={styles.specText}>
            • 单方向关键字（如 top / left）的另一轴自动居中，无渲染异常或偏移错位。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <View style={styles.imageFrame}>
            <Image
              contentFit={contentFit}
              contentPosition={position}
              onError={handleError}
              onLoad={handleLoad}
              source={currentAsset.source}
              style={styles.previewImage}
            />
          </View>
          <Text style={styles.caption}>
            容器尺寸：宽 100% × 高 200 · 当前定位：{position}（contentFit={contentFit}）
          </Text>
        </View>

        <Text style={styles.sectionLabel}>contentPosition 字符串简写</Text>
        <ActionRow>
          {POSITION_OPTIONS.map(pos => (
            <ActionButton
              key={pos}
              label={pos}
              onPress={() => handleSelectPosition(pos)}
              tone={position === pos ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>辅助观察参数</Text>
        <ActionRow>
          <ActionButton
            label="fit: none"
            onPress={() => handleSelectFit('none')}
            tone={contentFit === 'none' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="fit: contain"
            onPress={() => handleSelectFit('contain')}
            tone={contentFit === 'contain' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="sample.png"
            onPress={() => handleSelectAsset('sample')}
            tone={assetKey === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="app-icon.png"
            onPress={() => handleSelectAsset('appIcon')}
            tone={assetKey === 'appIcon' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="contentPosition" value={`"${position}"`} />
        <DataRow label="contentFit" value={contentFit} />
        <DataRow label="当前图片" value={currentAsset.label} />
        <DataRow
          label="原始尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工确认所选方位的边缘对齐与另一轴的居中行为。" manual />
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
    height: 200,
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
