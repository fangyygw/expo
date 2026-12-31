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

type ArrayMode = 'imageSourceArray' | 'stringArray';
type BoxSizeKey = 'small' | 'medium' | 'large';

const IMAGE_SOURCE_CANDIDATES: ImageSource[] = [
  { uri: 'https://picsum.photos/id/10/120/90', width: 120, height: 90 },
  { uri: 'https://picsum.photos/id/10/320/240', width: 320, height: 240 },
  { uri: 'https://picsum.photos/id/10/800/600', width: 800, height: 600 },
];

const STRING_CANDIDATES: string[] = [
  'https://picsum.photos/id/20/160/120',
  'https://picsum.photos/id/20/400/300',
  'https://picsum.photos/id/20/800/600',
];

const BOX_SIZES: Record<BoxSizeKey, { label: string; width: number; height: number }> = {
  small: { label: '小容器 (80×60)', width: 80, height: 60 },
  medium: { label: '中容器 (180×135)', width: 180, height: 135 },
  large: { label: '大容器 (280×210)', width: 280, height: 210 },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '选图加载成功' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '选图加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01004() {
  const [mode, setMode] = useState<ArrayMode>('imageSourceArray');
  const [sizeKey, setSizeKey] = useState<BoxSizeKey>('small');
  const [reloadKey, setReloadKey] = useState(0);
  const [loadInfo, setLoadInfo] = useState<{
    url?: string;
    width?: number;
    height?: number;
    cacheType?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentBox = BOX_SIZES[sizeKey];
  const currentSource: ImageSource[] | string[] = mode === 'imageSourceArray'
    ? IMAGE_SOURCE_CANDIDATES
    : STRING_CANDIDATES;

  const triggerReload = (nextMode: ArrayMode, nextSize: BoxSizeKey) => {
    setMode(nextMode);
    setSizeKey(nextSize);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `开始按容器 ${BOX_SIZES[nextSize].label} 从 ${nextMode === 'imageSourceArray' ? 'ImageSource[]' : 'string[]'} 选图...`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      url: event.source.url,
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          mode,
          container: { width: currentBox.width, height: currentBox.height },
          selectedSource: info,
          candidates: currentSource,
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
          mode,
          container: { width: currentBox.width, height: currentBox.height },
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
            测试设备已联网，可访问多分辨率远程测试图片候选源（120×90 / 320×240 / 800×600）。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 在「ImageSource[] (带宽高)」模式下依次切换「小容器 (80×60)」「中容器 (180×135)」「大容器 (280×210)」。</Text>
          <Text style={styles.specText}>2. 观察底部 onLoad.source.url 与实际加载尺寸是否随容器尺寸自动选图。</Text>
          <Text style={styles.specText}>3. 切换到「string[] (URL 数组)」模式并再次切换容器尺寸，核对选图与加载结果。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 传入 ImageSource[] 时能根据容器尺寸和设备像素比自动匹配最合适分辨率的 URL。</Text>
          <Text style={styles.specText}>• 传入 string[] 时也能正常选中并加载候选源，不报错不崩溃。</Text>
          <Text style={styles.specText}>• onLoad 返回具体的 source.url、width 与 height。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewStage}>
          <View
            style={[
              styles.sizedContainer,
              { height: currentBox.height, width: currentBox.width },
            ]}
          >
            <Image
              key={`${mode}-${sizeKey}-${reloadKey}`}
              contentFit="cover"
              onError={handleError}
              onLoad={handleLoad}
              responsivePolicy="live"
              source={currentSource}
              style={styles.previewImage}
            />
          </View>
        </View>

        <ActionRow>
          <ActionButton
            label="ImageSource[] (带宽高)"
            onPress={() => triggerReload('imageSourceArray', sizeKey)}
            tone={mode === 'imageSourceArray' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="string[] (URL 数组)"
            onPress={() => triggerReload('stringArray', sizeKey)}
            tone={mode === 'stringArray' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label={BOX_SIZES.small.label}
            onPress={() => triggerReload(mode, 'small')}
            tone={sizeKey === 'small' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={BOX_SIZES.medium.label}
            onPress={() => triggerReload(mode, 'medium')}
            tone={sizeKey === 'medium' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={BOX_SIZES.large.label}
            onPress={() => triggerReload(mode, 'large')}
            tone={sizeKey === 'large' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新加载"
            onPress={() => triggerReload(mode, sizeKey)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow
          label="候选源类型"
          value={mode === 'imageSourceArray' ? 'ImageSource[] (含 width/height)' : 'string[]'}
        />
        <DataRow label="容器尺寸" value={`${currentBox.width} × ${currentBox.height}`} />
        <DataRow label="命中 URL" value={loadInfo.url ?? '-'} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <CaseResult state={result} expected="核对候选源回调及尺寸，人工确认不同容器下选图效果。" manual />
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
  previewStage: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 234,
    padding: 12,
  },
  sizedContainer: {
    backgroundColor: '#E5E7EB',
    borderColor: '#2563EB',
    borderRadius: 8,
    borderWidth: 2,
    overflow: 'hidden',
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
