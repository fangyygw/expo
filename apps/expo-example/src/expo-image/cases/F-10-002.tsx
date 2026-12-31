import { CaseResult } from '@/src/registry';
import { Asset } from 'expo-asset';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageRef,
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
  formatError,
} from '@/src/ui';

type ThumbMode = 'sampleRef' | 'sampleUri' | 'largeRef' | 'largeUri';

const MODE_META: Record<ThumbMode, { label: string; asset: number; assetName: string; isUri: boolean }> = {
  sampleRef: {
    label: 'ImageRef (sample.png)',
    asset: samplePng,
    assetName: 'sample.png',
    isUri: false,
  },
  sampleUri: {
    label: '本地 URI (sample.png)',
    asset: samplePng,
    assetName: 'sample.png',
    isUri: true,
  },
  largeRef: {
    label: '超 100px 大图 ImageRef (app-icon.png)',
    asset: appIconPng,
    assetName: 'app-icon.png',
    isUri: false,
  },
  largeUri: {
    label: '超 100px 大图 URI (app-icon.png)',
    asset: appIconPng,
    assetName: 'app-icon.png',
    isUri: true,
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '编码完成' };
  if (phase === 'error') return { tone: 'danger', text: '编码失败' };
  if (phase === 'running') return { tone: 'signal', text: '编码中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F10002() {
  const [activeMode, setActiveMode] = useState<ThumbMode>('sampleRef');
  const [thumbhash, setThumbhash] = useState<string | null>(null);
  const [sourceDimensions, setSourceDimensions] = useState('-');
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined);
  const [renderStatus, setRenderStatus] = useState('-');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentMeta = MODE_META[activeMode];

  const handleGenerate = async (mode: ThumbMode) => {
    const meta = MODE_META[mode];
    setActiveMode(mode);
    setResult({
      phase: 'running',
      output: `正在生成 ThumbHash: ${meta.label}...`,
    });

    const start = Date.now();
    let loadedRef: ImageRef | null = null;

    try {
      let input: string | ImageRef;
      let width: number | null = null;
      let height: number | null = null;
      let inputDetail: string;

      if (!meta.isUri) {
        loadedRef = await Image.loadAsync(meta.asset);
        input = loadedRef;
        width = loadedRef.width;
        height = loadedRef.height;
        inputDetail = `ImageRef (${width}×${height})`;
      } else {
        const asset = Asset.fromModule(meta.asset);
        await asset.downloadAsync();
        if (!asset.localUri) {
          throw new Error('Asset.downloadAsync() 未返回有效的 localUri');
        }
        input = asset.localUri;
        width = asset.width;
        height = asset.height;
        inputDetail = asset.localUri;
      }

      const dimText = width && height ? `${width} × ${height}` : '未知';
      setSourceDimensions(dimText);

      const hash = await Image.generateThumbhashAsync(input);
      const elapsed = Date.now() - start;
      setDurationMs(elapsed);

      if (!hash) {
        setThumbhash(null);
        setRenderStatus('生成为空');
        setResult({
          phase: 'error',
          output: JSON.stringify(
            {
              mode: meta.label,
              asset: meta.assetName,
              sourceDimensions: dimText,
              thumbhash: hash,
              durationMs: elapsed,
            },
            null,
            2
          ),
        });
        return;
      }

      setThumbhash(hash);
      setRenderStatus('回显加载中...');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            mode: meta.label,
            asset: meta.assetName,
            input: inputDetail,
            sourceDimensions: dimText,
            over100pxAutoDownscale: Boolean(
              (width !== null && width > 100) || (height !== null && height > 100)
            ),
            thumbhash: hash,
            length: hash.length,
            durationMs: elapsed,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setDurationMs(Date.now() - start);
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    } finally {
      loadedRef?.release();
    }
  };

  const handleClear = () => {
    setThumbhash(null);
    setSourceDimensions('-');
    setDurationMs(undefined);
    setRenderStatus('-');
    setResult({ phase: 'idle' });
  };

  const handlePreviewLoad = (event: ImageLoadEventData) => {
    setRenderStatus(`回显成功 (${event.source.width} × ${event.source.height})`);
  };

  const handlePreviewError = (event: ImageErrorEventData) => {
    setRenderStatus(`回显失败: ${event.error}`);
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置 sample.png 与尺寸超过 100×100 的大图 app-icon.png，离线即可测试 ThumbHash 编解码。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「ImageRef (sample.png)」验证从 ImageRef 生成 ThumbHash 并回显。
          </Text>
          <Text style={styles.specText}>
            2. 点击「本地 URI (sample.png)」验证从本地 file:// URI 生成 ThumbHash 并回显。
          </Text>
          <Text style={styles.specText}>
            3. 分别点击「超 100px 大图 (ImageRef)」与「超 100px 大图 (本地 URI)」使用 app-icon.png 验证超过 100px 阈值时自动缩小后编码不报错。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• ImageRef、本地 URI 及超 100px 大图均成功生成非空 ThumbHash 字符串。</Text>
          <Text style={styles.specText}>• 将生成的 thumbhash 直接传入 Image source={'{{ thumbhash }}'} 可正确渲染回显。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.compareRow}>
          <View style={styles.compareCard}>
            <Text style={styles.compareLabel}>原图 ({currentMeta.assetName})</Text>
            <View style={styles.previewBox}>
              <Image contentFit="contain" source={currentMeta.asset} style={styles.previewImage} />
            </View>
          </View>

          <View style={styles.compareCard}>
            <Text style={styles.compareLabel}>ThumbHash 回显</Text>
            <View style={styles.previewBox}>
              {thumbhash
                ? (
                    <Image
                      key={thumbhash}
                      contentFit="contain"
                      onError={handlePreviewError}
                      onLoad={handlePreviewLoad}
                      source={{ thumbhash }}
                      style={styles.previewImage}
                    />
                  )
                : (
                    <Text style={styles.placeholderText}>点击下方按钮生成</Text>
                  )}
            </View>
          </View>
        </View>

        <ActionRow>
          <ActionButton
            label="ImageRef (sample.png)"
            onPress={() => {
              void handleGenerate('sampleRef');
            }}
            tone={activeMode === 'sampleRef' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="本地 URI (sample.png)"
            onPress={() => {
              void handleGenerate('sampleUri');
            }}
            tone={activeMode === 'sampleUri' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="超 100px 大图 (ImageRef)"
            onPress={() => {
              void handleGenerate('largeRef');
            }}
            tone={activeMode === 'largeRef' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="超 100px 大图 (本地 URI)"
            onPress={() => {
              void handleGenerate('largeUri');
            }}
            tone={activeMode === 'largeUri' ? 'primary' : 'secondary'}
          />
          <ActionButton label="清空结果" onPress={handleClear} tone="secondary" />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前测试模式" value={currentMeta.label} />
        <DataRow label="原图尺寸" value={sourceDimensions} />
        <DataRow
          label="编码耗时"
          value={durationMs !== undefined ? `${durationMs} ms` : '-'}
        />
        <DataRow label="ThumbHash 长度" value={thumbhash ? `${thumbhash.length} chars` : '-'} />
        <DataRow label="ThumbHash" value={thumbhash ?? '-'} />
        <DataRow label="回显状态" value={renderStatus} />
        <CaseResult state={result} expected="核对各源返回非空 ThumbHash，人工确认哈希图回显。" manual />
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
  compareRow: {
    flexDirection: 'row',
    gap: 10,
  },
  compareCard: {
    flex: 1,
    gap: 6,
  },
  compareLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
  },
  previewBox: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 140,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 8,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  placeholderText: {
    color: '#6B7280',
    fontSize: 12,
    paddingHorizontal: 8,
    textAlign: 'center',
  },
});
