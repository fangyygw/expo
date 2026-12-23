import { CaseResult } from '@/src/registry';
import { Image, useImage } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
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

type SourceKey = 'appIcon' | 'sample';
type SizePresetKey = 'original' | 'w200' | 'h120' | 'box64';
type TintKey = 'none' | 'red' | 'blue' | 'green';

const SOURCES: Record<SourceKey, { label: string; source: number }> = {
  appIcon: { label: 'app-icon.png (1024×1024)', source: appIconPng },
  sample: { label: 'sample.png (160×96)', source: samplePng },
};

const SIZE_PRESETS: Record<
  SizePresetKey,
  { label: string; maxWidth?: number; maxHeight?: number }
> = {
  original: { label: '不限制' },
  w200: { label: 'maxWidth: 200', maxWidth: 200 },
  h120: { label: 'maxHeight: 120', maxHeight: 120 },
  box64: { label: '64 × 64', maxWidth: 64, maxHeight: 64 },
};

const TINT_PRESETS: Record<TintKey, { label: string; color?: string }> = {
  none: { label: '无着色' },
  red: { label: '#EF4444', color: '#EF4444' },
  blue: { label: '#2563EB', color: '#2563EB' },
  green: { label: '#10B981', color: '#10B981' },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '加载完成' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '重新加载中' };
  return { tone: 'neutral', text: '待加载' };
}

export default function F08002() {
  const [sourceKey, setSourceKey] = useState<SourceKey>('appIcon');
  const [sizeKey, setSizeKey] = useState<SizePresetKey>('w200');
  const [tintKey, setTintKey] = useState<TintKey>('none');
  const [depVersion, setDepVersion] = useState(1);
  const [loadSeq, setLoadSeq] = useState(0);
  const [lastTrigger, setLastTrigger] = useState('初始加载');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'running',
    output: '正在通过 useImage 加载初始配置...',
  });

  const lastTriggerRef = useRef(lastTrigger);
  lastTriggerRef.current = lastTrigger;

  const currentSource = SOURCES[sourceKey];
  const currentSize = SIZE_PRESETS[sizeKey];
  const currentTint = TINT_PRESETS[tintKey];

  const imageRef = useImage(
    currentSource.source,
    {
      maxWidth: currentSize.maxWidth,
      maxHeight: currentSize.maxHeight,
      tintColor: currentTint.color,
      onError(error) {
        setResult({
          phase: 'error',
          output: formatError(error),
        });
      },
    },
    [depVersion]
  );

  const lastImage = useRef<typeof imageRef>(null);
  const sequence = useRef(0);
  useEffect(() => {
    // useImage keeps the previous ref until the new options have finished loading.
    if (!imageRef || imageRef === lastImage.current) {
      return;
    }
    lastImage.current = imageRef;
    const nextSeq = ++sequence.current;
    setLoadSeq(nextSeq);
    const failures: string[] = [];
    if (!(imageRef.width > 0 && imageRef.height > 0)) {
      failures.push(`尺寸无效 (${imageRef.width} × ${imageRef.height})`);
    }
    if (currentSize.maxWidth !== undefined && imageRef.width > currentSize.maxWidth) {
      failures.push(`width=${imageRef.width} 超出 maxWidth=${currentSize.maxWidth}`);
    }
    if (currentSize.maxHeight !== undefined && imageRef.height > currentSize.maxHeight) {
      failures.push(`height=${imageRef.height} 超出 maxHeight=${currentSize.maxHeight}`);
    }
    setResult({
      phase: failures.length === 0 ? 'success' : 'error',
      output: JSON.stringify(
        {
          loadSeq: nextSeq,
          depVersion,
          trigger: lastTriggerRef.current,
          assertionsPassed: failures.length === 0,
          ...(failures.length > 0 ? { assertionErrors: failures } : {}),
          source: currentSource.label,
          options: {
            maxWidth: currentSize.maxWidth ?? null,
            maxHeight: currentSize.maxHeight ?? null,
            tintColor: currentTint.color ?? null,
          },
          imageRef: {
            width: imageRef.width,
            height: imageRef.height,
            scale: imageRef.scale,
            nativeRefType: imageRef.nativeRefType,
          },
          loadedAt: new Date().toISOString(),
        },
        null,
        2
      ),
    });
  }, [
    imageRef,
    depVersion,
    currentSource.label,
    currentSize.maxWidth,
    currentSize.maxHeight,
    currentTint.color,
  ]);

  const handleSelectSource = (key: SourceKey) => {
    if (key === sourceKey) return;
    setSourceKey(key);
    setLastTrigger(`切换图片源 -> ${SOURCES[key].label}`);
    setResult({ phase: 'running', output: `切换图片源 -> ${SOURCES[key].label}` });
  };

  const handleSelectSize = (key: SizePresetKey) => {
    setSizeKey(key);
    setLastTrigger(`更新尺寸选项 -> ${SIZE_PRESETS[key].label}`);
    setDepVersion(v => v + 1);
    setResult({ phase: 'running', output: `更新缩放选项 -> ${SIZE_PRESETS[key].label}` });
  };

  const handleSelectTint = (key: TintKey) => {
    setTintKey(key);
    setLastTrigger(`更新 tintColor -> ${TINT_PRESETS[key].label}`);
    setDepVersion(v => v + 1);
    setResult({ phase: 'running', output: `更新 tintColor -> ${TINT_PRESETS[key].label}` });
  };

  const handleBumpDependencies = () => {
    setLastTrigger('手动递增 dependencies ([depVersion])');
    setDepVersion(v => v + 1);
    setResult({
      phase: 'running',
      output: `递增 depVersion -> ${depVersion + 1}，验证 dependencies 触发重载...`,
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            内置 app-icon.png (1024×1024) 与 sample.png (160×96)，无需网络连接；useImage 签名使用 [depVersion] 作为依赖数组。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 依次切换 maxWidth / maxHeight 档位，观察返回 ImageRef 的 width × height 是否按比例缩放。</Text>
          <Text style={styles.specText}>2. 切换 tintColor（无着色 / 红 / 蓝 / 绿），观察非透明像素着色效果。</Text>
          <Text style={styles.specText}>3. 在不改变图片源与选项的前提下，点击「递增 dependencies」，观察加载次数 loadSeq 递增。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 设置 maxWidth / maxHeight 后 ImageRef 尺寸不超过限制且保持纵横比。</Text>
          <Text style={styles.specText}>• tintColor 生效且可清除；点击「递增 dependencies」能稳定触发 useImage 重新加载。</Text>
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

        <Text style={styles.groupLabel}>图片源</Text>
        <ActionRow>
          <ActionButton
            label="app-icon (1024px)"
            onPress={() => handleSelectSource('appIcon')}
            tone={sourceKey === 'appIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="sample (160×96)"
            onPress={() => handleSelectSource('sample')}
            tone={sourceKey === 'sample' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.groupLabel}>maxWidth / maxHeight 选项</Text>
        <ActionRow>
          {(Object.keys(SIZE_PRESETS) as SizePresetKey[]).map(key => (
            <ActionButton
              key={key}
              label={SIZE_PRESETS[key].label}
              onPress={() => handleSelectSize(key)}
              tone={sizeKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.groupLabel}>tintColor 选项</Text>
        <ActionRow>
          {(Object.keys(TINT_PRESETS) as TintKey[]).map(key => (
            <ActionButton
              key={key}
              label={TINT_PRESETS[key].label}
              onPress={() => handleSelectTint(key)}
              tone={tintKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.groupLabel}>dependencies 依赖数组触发</Text>
        <ActionRow>
          <ActionButton
            label={`递增 dependencies (当前: ${depVersion})`}
            onPress={handleBumpDependencies}
            tone="primary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="dependencies 版本" value={String(depVersion)} />
        <DataRow label="已加载次数 (loadSeq)" value={String(loadSeq)} />
        <DataRow
          label="选项 (maxW / maxH)"
          value={`${currentSize.maxWidth ?? '不限'} / ${currentSize.maxHeight ?? '不限'}`}
        />
        <DataRow label="tintColor" value={currentTint.color ?? 'null'} />
        <DataRow
          label="实际 ImageRef 尺寸"
          value={imageRef ? `${imageRef.width} × ${imageRef.height} (scale=${imageRef.scale})` : '-'}
        />
        <CaseResult state={result} expected="核对尺寸上限与依赖重载，人工确认着色和还原效果。" manual />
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
  groupLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
