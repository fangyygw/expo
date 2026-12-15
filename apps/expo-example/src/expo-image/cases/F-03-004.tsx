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

type AssetKey = 'appIcon' | 'sample';

const BLUR_PRESETS = [0, 5, 15, 30, 50] as const;

const ASSET_MAP: Record<AssetKey, { label: string; source: number }> = {
  appIcon: { label: 'app-icon.png', source: appIconPng },
  sample: { label: 'sample.png', source: samplePng },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '模糊参数已更新' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03004() {
  const [blurRadius, setBlurRadius] = useState<number>(0);
  const [assetKey, setAssetKey] = useState<AssetKey>('appIcon');
  const [loadInfo, setLoadInfo] = useState<{
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentAsset = ASSET_MAP[assetKey];

  const updateBlur = (nextRadius: number, action: string) => {
    const clamped = Math.max(0, Math.min(100, nextRadius));
    setBlurRadius(clamped);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action,
          asset: currentAsset.label,
          blurEnabled: clamped > 0,
          blurRadius: clamped,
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
      output: `切换图片为 ${ASSET_MAP[nextAsset].label}，当前 blurRadius=${blurRadius}`,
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
          blurRadius,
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
          blurRadius,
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
            已加载清晰本地图片（默认 app-icon.png，可切换 sample.png），无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 依次点击预设模糊半径 0 / 5 / 15 / 30 / 50，观察高斯模糊强度递增。
          </Text>
          <Text style={styles.specText}>
            2. 使用 -5 / -1 / +1 / +5 步进微调模糊半径。
          </Text>
          <Text style={styles.specText}>
            3. 点击「归零关闭 (0)」验证模糊效果彻底清除并恢复原图清晰度。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • blurRadius 越大图像越模糊，动态更新流畅无卡顿或白屏。
          </Text>
          <Text style={styles.specText}>
            • 当 blurRadius 为 0 时完全关闭模糊，边缘与文字细节清晰锐利。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            blurRadius={blurRadius}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={currentAsset.source}
            style={styles.previewImage}
          />
          <Text style={styles.caption}>
            当前 blurRadius = {blurRadius}（{blurRadius === 0 ? '关闭模糊' : '高斯模糊生效中'}）
          </Text>
        </View>

        <Text style={styles.sectionLabel}>预设模糊半径</Text>
        <ActionRow>
          {BLUR_PRESETS.map(value => (
            <ActionButton
              key={value}
              label={`blur: ${value}`}
              onPress={() => updateBlur(value, `preset(${value})`)}
              tone={blurRadius === value ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>步进微调与归零（范围 0 ~ 100）</Text>
        <ActionRow>
          <ActionButton
            disabled={blurRadius <= 0}
            label="-5"
            onPress={() => updateBlur(blurRadius - 5, 'step(-5)')}
            tone="secondary"
          />
          <ActionButton
            disabled={blurRadius <= 0}
            label="-1"
            onPress={() => updateBlur(blurRadius - 1, 'step(-1)')}
            tone="secondary"
          />
          <ActionButton
            disabled={blurRadius >= 100}
            label="+1"
            onPress={() => updateBlur(blurRadius + 1, 'step(+1)')}
            tone="secondary"
          />
          <ActionButton
            disabled={blurRadius >= 100}
            label="+5"
            onPress={() => updateBlur(blurRadius + 5, 'step(+5)')}
            tone="secondary"
          />
          <ActionButton
            label="归零关闭 (0)"
            onPress={() => updateBlur(0, 'reset(0)')}
            tone={blurRadius === 0 ? 'primary' : 'danger'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>测试图片源</Text>
        <ActionRow>
          <ActionButton
            label="app-icon.png"
            onPress={() => handleSelectAsset('appIcon')}
            tone={assetKey === 'appIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="sample.png"
            onPress={() => handleSelectAsset('sample')}
            tone={assetKey === 'sample' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="blurRadius" value={blurRadius} />
        <DataRow label="模糊状态" value={blurRadius > 0 ? '已开启' : '已关闭 (0)'} />
        <DataRow label="当前图片" value={currentAsset.label} />
        <DataRow
          label="原始尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工确认模糊强度随 blurRadius 变化，回到 0 后恢复清晰。" manual />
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
    gap: 8,
    padding: 12,
  },
  previewImage: {
    height: 180,
    width: '100%',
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
