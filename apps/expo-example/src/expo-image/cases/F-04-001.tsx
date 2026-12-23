import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageSource,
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

type SourceKey = 'sample' | 'appIcon' | 'remoteA' | 'remoteB';

const DURATION_PRESETS = [0, 250, 800, 1500] as const;

const SOURCE_ORDER: SourceKey[] = ['sample', 'appIcon', 'remoteA', 'remoteB'];

const SOURCE_MAP: Record<SourceKey, { label: string; source: number | ImageSource }> = {
  sample: {
    label: 'sample.png',
    source: samplePng,
  },
  appIcon: {
    label: 'app-icon.png',
    source: appIconPng,
  },
  remoteA: {
    label: '远程图 A',
    source: { uri: 'https://picsum.photos/id/10/500/320' },
  },
  remoteB: {
    label: '远程图 B',
    source: { uri: 'https://picsum.photos/id/28/500/320' },
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '过渡完成' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '切换中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F04001() {
  const [transitionMs, setTransitionMs] = useState<number>(800);
  const [sourceKey, setSourceKey] = useState<SourceKey>('sample');
  const [switchCount, setSwitchCount] = useState<number>(0);
  const [lastEvent, setLastEvent] = useState<string>('-');
  const [loadInfo, setLoadInfo] = useState<{
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentSource = SOURCE_MAP[sourceKey];

  const handleSelectDuration = (ms: number) => {
    setTransitionMs(ms);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'setTransitionDuration',
          source: currentSource.label,
          transition: ms,
        },
        null,
        2
      ),
    });
  };

  const handleSelectSource = (nextKey: SourceKey) => {
    // An unchanged source does not trigger a new native load.
    if (nextKey === sourceKey) return;
    setSourceKey(nextKey);
    setSwitchCount(n => n + 1);
    setLastEvent('switching');
    setResult({
      phase: 'running',
      output: `切换图片至 ${SOURCE_MAP[nextKey].label}，transition=${transitionMs}ms (cross-dissolve)`,
    });
  };

  const handleNextSource = () => {
    const idx = SOURCE_ORDER.indexOf(sourceKey);
    const nextKey = SOURCE_ORDER[(idx + 1) % SOURCE_ORDER.length] ?? 'sample';
    handleSelectSource(nextKey);
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      height: event.source.height,
      width: event.source.width,
    };
    setLoadInfo(info);
    setLastEvent('onLoad');
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          source: currentSource.label,
          switchCount,
          transitionMs,
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleDisplay = () => {
    setLastEvent('onDisplay');
  };

  const handleError = (event: ImageErrorEventData) => {
    setLastEvent('onError');
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          error: event.error,
          event: 'onError',
          source: currentSource.label,
          transitionMs,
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
            同一 Image 实例保持挂载状态，通过切换 source 触发数字时长 transition 的 cross-dissolve 淡入淡出过渡。本地图可离线测试，远程图 A/B 需联网。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 分别选择 transition 时长 0 / 250 / 800 / 1500（毫秒）。
          </Text>
          <Text style={styles.specText}>
            2. 点击「切换下一张」或直接点击不同图片源，观察新旧图片之间的淡入淡出节奏。
          </Text>
          <Text style={styles.specText}>
            3. 对比 0ms（立即切换无动画）与 1500ms（明显慢速交叉淡入淡出）的视觉差异。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • transition=0 时瞬间完成切换；250 / 800 / 1500ms 呈现平滑 cross-dissolve 过渡且时长与数值成正比。
          </Text>
          <Text style={styles.specText}>
            • 连续快速切换图片源不闪退、不卡死，最终稳定停留在目标图片并触发 onLoad / onDisplay。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            contentFit="cover"
            onDisplay={handleDisplay}
            onError={handleError}
            onLoad={handleLoad}
            source={currentSource.source}
            style={styles.previewImage}
            transition={transitionMs}
          />
          <Text style={styles.caption}>
            当前时长：{transitionMs} ms（cross-dissolve） · 当前图源：{currentSource.label}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>transition 时长（ms）</Text>
        <ActionRow>
          {DURATION_PRESETS.map(ms => (
            <ActionButton
              key={ms}
              label={`${ms} ms`}
              onPress={() => handleSelectDuration(ms)}
              tone={transitionMs === ms ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>切换图片源观察过渡</Text>
        <ActionRow>
          <ActionButton label="切换下一张 →" onPress={handleNextSource} tone="primary" />
          {SOURCE_ORDER.map(key => (
            <ActionButton
              key={key}
              label={SOURCE_MAP[key].label}
              onPress={() => handleSelectSource(key)}
              tone={sourceKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="transition" value={`${transitionMs} ms`} />
        <DataRow label="当前图片源" value={currentSource.label} />
        <DataRow label="已切换次数" value={switchCount} />
        <DataRow label="最近事件" value={lastEvent} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工对比关闭过渡与各时长的淡入，确认快速切换最后一张正确显示。" manual />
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
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    gap: 8,
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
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
