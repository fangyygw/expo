import { CaseResult } from '@/src/registry';
import { Image, type ImageErrorEventData, type ImageLoadEventData } from 'expo-image';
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
type TintColorOption = { label: string; value: string | null };

const TINT_OPTIONS: TintColorOption[] = [
  { label: '原色 (null)', value: null },
  { label: '科技蓝 #007AFF', value: '#007AFF' },
  { label: '警示红 #FF3B30', value: '#FF3B30' },
  { label: '翡翠绿 #34C759', value: '#34C759' },
  { label: '紫罗兰 #AF52DE', value: '#AF52DE' },
  { label: '活力橙 #FF9500', value: '#FF9500' },
];

const ASSET_MAP: Record<AssetKey, { label: string; source: number }> = {
  sample: { label: 'sample.png', source: samplePng },
  appIcon: { label: 'app-icon.png', source: appIconPng },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '着色已更新' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03005() {
  const [tintColor, setTintColor] = useState<string | null>('#007AFF');
  const [assetKey, setAssetKey] = useState<AssetKey>('sample');
  const [loadInfo, setLoadInfo] = useState<{
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentAsset = ASSET_MAP[assetKey];

  const handleSelectTint = (nextColor: string | null) => {
    setTintColor(nextColor);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: nextColor === null ? 'clearTintColor' : 'setTintColor',
          asset: currentAsset.label,
          tintColor: nextColor,
          tinted: nextColor !== null,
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
      output: `切换图片为 ${ASSET_MAP[nextAsset].label}，tintColor=${tintColor ?? 'null'}`,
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
          event: 'onLoad',
          tintColor,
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
          error: event.error,
          event: 'onError',
          tintColor,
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
            已加载本地 PNG 图片（默认 sample.png，可切换 app-icon.png），用于观察不透明像素的模板着色效果。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 依次点击五种预设颜色（#007AFF / #FF3B30 / #34C759 / #AF52DE / #FF9500），观察图片不透明区域实时着色。
          </Text>
          <Text style={styles.specText}>
            2. 点击「原色 (null)」或「清除 tintColor」按钮，验证恢复图片原始色彩。
          </Text>
          <Text style={styles.specText}>
            3. 切换 sample.png 与 app-icon.png 验证着色状态保持与恢复一致。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 设置 tintColor 后，图像所有非透明像素均被渲染为目标颜色，透明区域保持透明。
          </Text>
          <Text style={styles.specText}>
            • 将 tintColor 置为 null 后立即恢复原始图像色彩，无残色或闪烁。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={currentAsset.source}
            style={styles.previewImage}
            tintColor={tintColor}
          />
          <View style={styles.swatchRow}>
            <View
              style={[
                styles.swatchDot,
                tintColor ? { backgroundColor: tintColor } : styles.swatchNone,
              ]}
            />
            <Text style={styles.caption}>
              当前 tintColor：{tintColor ?? 'null（原色未着色）'}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>着色颜色预设</Text>
        <ActionRow>
          {TINT_OPTIONS.map(option => (
            <ActionButton
              key={option.value ?? 'null'}
              label={option.label}
              onPress={() => handleSelectTint(option.value)}
              tone={
                tintColor === option.value
                  ? option.value === null
                    ? 'danger'
                    : 'primary'
                  : 'secondary'
              }
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>图片源与重置</Text>
        <ActionRow>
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
          <ActionButton
            disabled={tintColor === null}
            label="清除 tintColor"
            onPress={() => handleSelectTint(null)}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="tintColor" value={tintColor ?? 'null'} />
        <DataRow label="着色状态" value={tintColor === null ? '已清除（原色）' : '已着色'} />
        <DataRow label="当前图片" value={currentAsset.label} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工确认着色、透明区域与清除后的原始颜色。" manual />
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
  previewImage: {
    height: 150,
    width: '100%',
  },
  swatchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  swatchDot: {
    borderColor: '#CBD5E1',
    borderRadius: 8,
    borderWidth: 1,
    height: 16,
    width: 16,
  },
  swatchNone: {
    backgroundColor: '#FFFFFF',
  },
  caption: {
    color: '#6B7280',
    fontSize: 12,
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
});
