import { CaseResult } from '@/src/registry';
import { Image, useImage } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import animationGif from '../../../assets/image/animation.gif';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  formatError,
  Panel,
  Tag,
} from '@/src/ui';

type AssetKey = 'staticPng' | 'animatedGif';

const ASSET_MAP: Record<AssetKey, { label: string; source: number }> = {
  staticPng: { label: '静态图 (sample.png)', source: samplePng },
  animatedGif: { label: '动图 (animation.gif)', source: animationGif },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: 'ImageRef 已就绪' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待加载' };
}

export default function F08001() {
  const [selected, setSelected] = useState<AssetKey>('staticPng');
  const [reloadTick, setReloadTick] = useState(0);
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'running',
    output: '正在通过 useImage 加载 sample.png...',
  });

  const current = ASSET_MAP[selected];

  const imageRef = useImage(
    current.source,
    {
      onError(error) {
        setResult({
          phase: 'error',
          output: formatError(error),
        });
      },
    },
    [reloadTick]
  );

  const lastImage = useRef<typeof imageRef>(null);
  useEffect(() => {
    if (!imageRef || imageRef === lastImage.current) {
      return;
    }
    lastImage.current = imageRef;
    const expectAnimated = selected === 'animatedGif';
    const actualAnimated = imageRef.isAnimated ?? false;
    const failures: string[] = [];
    if (!(imageRef.width > 0 && imageRef.height > 0)) {
      failures.push(`尺寸无效 (${imageRef.width} × ${imageRef.height})`);
    }
    if (!(imageRef.scale > 0)) {
      failures.push(`scale 无效 (${imageRef.scale})`);
    }
    if (imageRef.nativeRefType !== 'image') {
      failures.push(`nativeRefType 应为 "image"，实得 ${String(imageRef.nativeRefType)}`);
    }
    if (actualAnimated !== expectAnimated) {
      failures.push(`isAnimated 预期 ${String(expectAnimated)}，实得 ${String(actualAnimated)}`);
    }
    setResult({
      phase: failures.length === 0 ? 'success' : 'error',
      output: JSON.stringify(
        {
          asset: current.label,
          assertionsPassed: failures.length === 0,
          ...(failures.length > 0 ? { assertionErrors: failures } : {}),
          metadata: {
            width: imageRef.width,
            height: imageRef.height,
            scale: imageRef.scale,
            pixelWidth: Math.round(imageRef.width * imageRef.scale),
            pixelHeight: Math.round(imageRef.height * imageRef.scale),
            mediaType: imageRef.mediaType,
            isAnimated: actualAnimated,
            nativeRefType: imageRef.nativeRefType,
          },
        },
        null,
        2
      ),
    });
  }, [imageRef, current.label, selected]);

  const handleSelect = (key: AssetKey) => {
    if (key === selected) return;
    setSelected(key);
    setResult({
      phase: 'running',
      output: `正在通过 useImage 切换加载 ${ASSET_MAP[key].label}...`,
    });
  };

  const handleReload = () => {
    setReloadTick(n => n + 1);
    setResult({
      phase: 'running',
      output: `正在重新加载 ${current.label}...`,
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置本地静态图 assets/image/sample.png 与动图 assets/image/animation.gif，无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察 useImage 加载 sample.png 后返回的 ImageRef 元数据与渲染画面。</Text>
          <Text style={styles.specText}>
            2. 点击「动图 (animation.gif)」切换资源，比对 width / height / scale / mediaType / isAnimated / nativeRefType。
          </Text>
          <Text style={styles.specText}>3. 点击「重新加载」验证钩子重新加载并正常渲染。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• {'<Image source={imageRef} />'} 正常渲染静态图与动图。</Text>
          <Text style={styles.specText}>
            • 两种资源均返回有效 width / height / scale（大于 0）与 nativeRefType，且 animation.gif 的 isAnimated 为 true。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          {imageRef
            ? (
                <Image
                  contentFit="contain"
                  source={imageRef}
                  style={styles.previewImage}
                />
              )
            : <Text style={styles.loadingText}>ImageRef 加载中...</Text>}
        </View>

        <ActionRow>
          <ActionButton
            label="静态图 (sample.png)"
            onPress={() => handleSelect('staticPng')}
            tone={selected === 'staticPng' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="动图 (animation.gif)"
            onPress={() => handleSelect('animatedGif')}
            tone={selected === 'animatedGif' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新加载"
            onPress={handleReload}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前资源" value={current.label} />
        <DataRow label="width × height" value={imageRef ? `${imageRef.width} × ${imageRef.height}` : '-'} />
        <DataRow label="scale" value={imageRef ? String(imageRef.scale) : '-'} />
        <DataRow label="mediaType" value={imageRef ? String(imageRef.mediaType) : '-'} />
        <DataRow
          label="isAnimated"
          value={imageRef ? String(imageRef.isAnimated ?? false) : '-'}
        />
        <DataRow label="nativeRefType" value={imageRef ? imageRef.nativeRefType : '-'} />
        <CaseResult state={result} expected="核对 ImageRef 元数据，人工确认静态图与动图实际渲染。" manual />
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
    padding: 12,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  loadingText: {
    color: '#6B7280',
    fontSize: 13,
  },
});
