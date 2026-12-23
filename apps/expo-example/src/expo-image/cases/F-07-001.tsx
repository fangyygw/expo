import { CaseResult } from '@/src/registry';
import {
  ImageBackground,
  type ImageErrorEventData,
  type ImageLoadEventData,
} from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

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

type BgSourceKey = 'sample' | 'appIcon' | 'remote';
type AlignKey = 'topLeft' | 'center' | 'bottomRight';

const BG_SOURCES: Record<BgSourceKey, { label: string; source: number | string }> = {
  sample: { label: 'sample.png', source: samplePng },
  appIcon: { label: 'app-icon.png', source: appIconPng },
  remote: { label: '远程背景图', source: 'https://picsum.photos/id/237/600/360' },
};

const ALIGN_MAP: Record<AlignKey, { label: string; style: ViewStyle }> = {
  topLeft: {
    label: '左上对齐',
    style: { alignItems: 'flex-start', justifyContent: 'flex-start' },
  },
  center: {
    label: '居中对齐',
    style: { alignItems: 'center', justifyContent: 'center' },
  },
  bottomRight: {
    label: '右下对齐',
    style: { alignItems: 'flex-end', justifyContent: 'flex-end' },
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '渲染与交互正常' };
  if (phase === 'error') return { tone: 'danger', text: '背景图加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待操作' };
}

export default function F07001() {
  const [bgKey, setBgKey] = useState<BgSourceKey>('sample');
  const [alignKey, setAlignKey] = useState<AlignKey>('center');
  const [overlayClicks, setOverlayClicks] = useState(0);
  const [loadSize, setLoadSize] = useState<string>('-');
  const [result, setResult] = useState<AsyncResultState>({ phase: 'idle' });

  const currentBg = BG_SOURCES[bgKey];
  const currentAlign = ALIGN_MAP[alignKey];

  const handleSelectBg = (key: BgSourceKey) => {
    if (key === bgKey) return;
    setBgKey(key);
    setResult({
      phase: 'running',
      output: `切换背景图 -> ${BG_SOURCES[key].label}`,
    });
  };

  const handleSelectAlign = (key: AlignKey) => {
    setAlignKey(key);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'changeContainerAlignment',
          background: currentBg.label,
          alignment: ALIGN_MAP[key].label,
          containerAlignStyle: ALIGN_MAP[key].style,
          overlayClicks,
        },
        null,
        2
      ),
    });
  };

  const handleOverlayPress = () => {
    const nextCount = overlayClicks + 1;
    setOverlayClicks(nextCount);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'overlayButtonPressed',
          overlayClicks: nextCount,
          background: currentBg.label,
          alignment: currentAlign.label,
        },
        null,
        2
      ),
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const dim = `${event.source.width} × ${event.source.height}`;
    setLoadSize(dim);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          background: currentBg.label,
          alignment: currentAlign.label,
          width: event.source.width,
          height: event.source.height,
          cacheType: event.cacheType,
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
          background: currentBg.label,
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
            本地背景图可离线验证；切换「远程背景图」需要网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 观察 ImageBackground 容器圆角、内边距与上层叠加徽章、标题和按钮。</Text>
          <Text style={styles.specText}>2. 点击背景图上的「叠加互动按钮」，验证子节点响应点击事件。</Text>
          <Text style={styles.specText}>3. 依次切换背景图片源与「左上 / 居中 / 右下对齐」，观察容器 style 对子节点布局的影响。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 背景图铺满圆角容器，children 清晰叠加在背景图上方不被遮挡。</Text>
          <Text style={styles.specText}>• 切换对齐方式时叠加卡片随之移动到对应角落或中心，叠加按钮点击计数实时递增。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <ImageBackground
          contentFit="cover"
          onError={handleError}
          onLoad={handleLoad}
          source={currentBg.source}
          style={[styles.bgContainer, currentAlign.style]}
        >
          <View style={styles.overlayCard}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>OVERLAY</Text>
            </View>
            <Text style={styles.overlayTitle}>ImageBackground 子节点</Text>
            <Text style={styles.overlaySubtitle}>
              {currentBg.label} · {currentAlign.label}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={handleOverlayPress}
              style={({ pressed }) => [
                styles.overlayButton,
                pressed && styles.overlayButtonPressed,
              ]}
            >
              <Text style={styles.overlayButtonText}>
                叠加互动按钮（已点 {overlayClicks} 次）
              </Text>
            </Pressable>
          </View>
        </ImageBackground>

        <ActionRow>
          <ActionButton
            label="sample.png"
            onPress={() => handleSelectBg('sample')}
            tone={bgKey === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="app-icon.png"
            onPress={() => handleSelectBg('appIcon')}
            tone={bgKey === 'appIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="远程背景图"
            onPress={() => handleSelectBg('remote')}
            tone={bgKey === 'remote' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="左上对齐"
            onPress={() => handleSelectAlign('topLeft')}
            tone={alignKey === 'topLeft' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="居中对齐"
            onPress={() => handleSelectAlign('center')}
            tone={alignKey === 'center' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="右下对齐"
            onPress={() => handleSelectAlign('bottomRight')}
            tone={alignKey === 'bottomRight' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前背景源" value={currentBg.label} />
        <DataRow label="叠加层对齐" value={currentAlign.label} />
        <DataRow label="叠加按钮点击数" value={String(overlayClicks)} />
        <DataRow label="背景图尺寸" value={loadSize} />
        <CaseResult state={result} expected="人工确认圆角背景、前景叠加与位置变化，并核对点击计数。" manual />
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
  bgContainer: {
    backgroundColor: '#1F2937',
    borderColor: '#D1D5DB',
    borderRadius: 16,
    borderWidth: 1,
    height: 220,
    overflow: 'hidden',
    padding: 16,
    width: '100%',
  },
  overlayCard: {
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    borderRadius: 12,
    gap: 6,
    maxWidth: '88%',
    padding: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#2563EB',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  overlayTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  overlaySubtitle: {
    color: '#D1D5DB',
    fontSize: 12,
  },
  overlayButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#10B981',
    borderRadius: 8,
    marginTop: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  overlayButtonPressed: {
    opacity: 0.8,
  },
  overlayButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
