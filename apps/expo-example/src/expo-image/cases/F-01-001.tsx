/* eslint-disable @stylistic/multiline-ternary */
import { CaseResult } from '@/src/registry';
import { Image, type ImageErrorEventData, type ImageLoadEventData } from 'expo-image';
import { useState } from 'react';
import { Image as RNImage, StyleSheet, Text, View } from 'react-native';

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

type LocalAssetKey = 'sample' | 'appIcon' | 'none';

const ASSET_MAP: Record<LocalAssetKey, { label: string; source: number | null }> = {
  sample: { label: 'sample.png', source: samplePng },
  appIcon: { label: 'app-icon.png', source: appIconPng },
  none: { label: 'null（空源）', source: null },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'signal', text: '收到 onLoad' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01001() {
  const [selected, setSelected] = useState<LocalAssetKey>('sample');
  const [reloadKey, setReloadKey] = useState(0);
  const [displayed, setDisplayed] = useState(false);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    url?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const current = ASSET_MAP[selected];
  const resolvedUri = current.source === null ? '-' : (RNImage.resolveAssetSource(current.source)?.uri ?? '-');

  const handleSelect = (key: LocalAssetKey) => {
    setSelected(key);
    setReloadKey(n => n + 1);
    setDisplayed(false);
    setLoadInfo({});
    if (key === 'none') {
      setResult({
        phase: 'success',
        output: JSON.stringify({ action: 'clear', source: null }, null, 2),
      });
    } else {
      setResult({
        phase: 'running',
        output: `正在加载本地资源: ${ASSET_MAP[key].label} (moduleId=${ASSET_MAP[key].source})`,
      });
    }
  };

  const handleLoadStart = () => {
    setResult({
      phase: 'running',
      output: `onLoadStart -> ${current.label}`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      url: event.source.url,
    };
    setLoadInfo(info);
    setResult({
      phase: info.width > 0 && info.height > 0 ? 'success' : 'error',
      output: JSON.stringify(
        {
          event: 'onLoad',
          asset: current.label,
          sourceId: current.source,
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
          event: 'onError',
          asset: current.label,
          resolvedUri,
          error: event.error,
        },
        null,
        2
      ),
    });
  };

  const handleReload = () => {
    handleSelect(selected);
  };

  const status = selected === 'none'
    ? { tone: 'neutral' as const, text: '已清空 source' }
    : getStatusMeta(result.phase);
  const displayStatus = selected === 'none' ? '空源'
    : displayed ? '已收到 onDisplay' : '尚未收到 onDisplay';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置本地静态资源 assets/image/sample.png 与 assets/app-icon.png，无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察默认加载的本地静态资源 sample.png。</Text>
          <Text style={styles.specText}>2. 点击「app-icon.png」验证动态切换本地资源 ID。</Text>
          <Text style={styles.specText}>3. 点击「清空 source」后再切回 PNG 资源，验证重新加载正常。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 预览区域清晰展示对应本地 PNG 图像，无闪退或报错。</Text>
          <Text style={styles.specText}>• 底部 Result 触发 onLoad，返回 width / height（均大于 0）与 cacheType。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${selected}-${reloadKey}`}
            contentFit="contain"
            onDisplay={() => setDisplayed(true)}
            onError={handleError}
            onLoad={handleLoad}
            onLoadStart={handleLoadStart}
            source={current.source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="sample.png"
            onPress={() => handleSelect('sample')}
            tone={selected === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="app-icon.png"
            onPress={() => handleSelect('appIcon')}
            tone={selected === 'appIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="清空 source"
            onPress={() => handleSelect('none')}
            tone={selected === 'none' ? 'danger' : 'secondary'}
          />
          <ActionButton label="重新加载" onPress={handleReload} tone="secondary" />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前资源" value={current.label} />
        <DataRow label="本地资源 ID" value={current.source === null ? 'null' : String(current.source)} />
        <DataRow label="解析 URI" value={resolvedUri} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <DataRow label="原生显示事件" value={displayStatus} />
        <CaseResult
          state={result}
          expected="核对 onLoad 的宽高与缓存类型，结合 onDisplay 人工确认 PNG 可见；空源应清空预览。"
          manual
        />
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
    alignItems: 'stretch',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 180,
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    flex: 1,
  },
});
