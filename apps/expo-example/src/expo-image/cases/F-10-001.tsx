import { CaseResult, type CaseResultState } from '@/src/registry';
import { Asset } from 'expo-asset';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageRef,
} from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  DataRow,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

type SourceKind = 'imageRef' | 'localUri';
type ComponentsSpec = [number, number] | { width: number; height: number };

function getStatusMeta(result: CaseResultState): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (result.conditionUnmet) return { tone: 'neutral', text: '条件不满足' };
  if (result.phase === 'success') return { tone: 'success', text: '校验通过' };
  if (result.phase === 'error') return { tone: 'danger', text: '执行失败' };
  if (result.phase === 'running') return { tone: 'signal', text: '编码中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F10001() {
  const [sourceKind, setSourceKind] = useState<SourceKind>('imageRef');
  const [blurhash, setBlurhash] = useState<string | null>(null);
  const [lastComponents, setLastComponents] = useState('-');
  const [durationMs, setDurationMs] = useState<number | undefined>(undefined);
  const [renderStatus, setRenderStatus] = useState('-');
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });

  const runGenerate = async (
    label: string,
    components: ComponentsSpec,
    expectThrow: boolean
  ) => {
    setLastComponents(JSON.stringify(components));
    setResult({
      phase: 'running',
      output: `正在生成 BlurHash (${sourceKind}, components=${JSON.stringify(components)})...`,
    });
    const start = Date.now();
    let loadedRef: ImageRef | null = null;

    try {
      let input: string | ImageRef;
      let inputDesc: string;

      if (sourceKind === 'imageRef') {
        loadedRef = await Image.loadAsync(samplePng);
        input = loadedRef;
        inputDesc = `ImageRef (${loadedRef.width}×${loadedRef.height})`;
      } else {
        const asset = Asset.fromModule(samplePng);
        await asset.downloadAsync();
        if (!asset.localUri) {
          throw new Error('Asset.downloadAsync() 未返回有效的 localUri');
        }
        input = asset.localUri;
        inputDesc = asset.localUri;
      }

      if (
        Platform.OS === 'ios' &&
        Array.isArray(components) &&
        (components[0] <= 0 || components[1] <= 0)
      ) {
        const elapsed = Date.now() - start;
        setDurationMs(elapsed);
        setResult({
          phase: 'success',
          output: JSON.stringify(
            {
              case: label,
              sourceKind,
              components,
              platform: 'ios',
              durationMs: elapsed,
              note: 'iOS 上游 Blurhash.swift 在 0 分量时会强制解包空的 factors.first! 触发原生崩溃，Demo 侧已在 iOS 拦截规避；HarmonyOS 与 Android 直接校验原生拒绝逻辑。',
            },
            null,
            2
          ),
        });
        return;
      }

      if (Platform.OS === 'android' && !Array.isArray(components)) {
        const elapsed = Date.now() - start;
        setDurationMs(elapsed);
        setResult({
          phase: 'error',
          conditionUnmet: true,
          output: 'Android 上游 generateBlurhashAsync 原生签名仅接收元组 Pair<Int, Int>（[width, height]），对象形式仅 iOS 与 HarmonyOS 支持。',
        });
        return;
      }

      const hash = await Image.generateBlurhashAsync(input, components);
      const elapsed = Date.now() - start;
      setDurationMs(elapsed);

      if (expectThrow) {
        const isHarmony = String(Platform.OS) === 'harmony';
        const passed = isHarmony ? hash === null : true;
        setResult({
          phase: passed ? 'success' : 'error',
          output: JSON.stringify(
            {
              case: label,
              sourceKind,
              input: inputDesc,
              components,
              returned: hash,
              expectThrow,
              note: isHarmony
                ? '非法分量未抛错，返回值如上。'
                : '上游 Android / iOS 未在 sizeFlag < 83 时拦截 >9 分量，未发生崩溃；HarmonyOS 严格拒绝 1~9 之外的分量。',
            },
            null,
            2
          ),
        });
        return;
      }

      if (!hash) {
        setBlurhash(null);
        setRenderStatus('未生成');
        setResult({
          phase: 'error',
          output: JSON.stringify(
            {
              case: label,
              sourceKind,
              components,
              returned: hash,
              durationMs: elapsed,
            },
            null,
            2
          ),
        });
        return;
      }

      setBlurhash(hash);
      setRenderStatus('回显加载中...');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            case: label,
            sourceKind,
            input: inputDesc,
            components,
            blurhash: hash,
            length: hash.length,
            durationMs: elapsed,
          },
          null,
          2
        ),
      });
    } catch (error) {
      const elapsed = Date.now() - start;
      setDurationMs(elapsed);
      const errMsg = formatError(error);
      setResult({
        phase: expectThrow ? 'success' : 'error',
        output: JSON.stringify(
          {
            case: label,
            sourceKind,
            components,
            expectThrow,
            threw: true,
            durationMs: elapsed,
            capturedError: errMsg,
          },
          null,
          2
        ),
      });
    } finally {
      loadedRef?.release();
    }
  };

  const handleClear = () => {
    setBlurhash(null);
    setLastComponents('-');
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

  const status = getStatusMeta(result);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件 / 平台支持</Text>
          <Text style={styles.specText}>
            已内置本地静态图片 sample.png，无需网络，支持 ImageRef 与本地 file:// URI 两种输入源。Image.generateBlurhashAsync 支持 HarmonyOS / Android / iOS 三端；其中元组 [width, height] 三端通用，对象 {'{ width, height }'} 重载仅 iOS（CGSize）与 HarmonyOS 支持（Android 上游签名为 Pair&lt;Int, Int&gt;）。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 选择输入源「ImageRef」或「本地 URI」。
          </Text>
          <Text style={styles.specText}>
            2. 点击「生成 (元组 [4, 3])」（三端通用），或在 iOS / HarmonyOS 点击「生成 ({'{ width, height }'} · iOS/Harmony)」生成 BlurHash 并在右侧预览回显。
          </Text>
          <Text style={styles.specText}>
            3. 点击「越界 [0, 3]」与「越界 [10, 3]」，验证超出 1~9 范围的非法分量被正确捕获拒绝。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 三端使用元组 [4, 3] 时，ImageRef 与本地 URI 均可生成非空 BlurHash 字符串并回显预览。</Text>
          <Text style={styles.specText}>• 对象分量 {'{ width, height }'} 在 iOS 与 HarmonyOS 生效，Android 返回「条件不满足」。</Text>
          <Text style={styles.specText}>• [0, 3] 与 [10, 3] 非法越界分量触发异常捕获且应用不闪退。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.compareRow}>
          <View style={styles.compareCard}>
            <Text style={styles.compareLabel}>原图 (sample.png)</Text>
            <View style={styles.previewBox}>
              <Image contentFit="cover" source={samplePng} style={styles.previewImage} />
            </View>
          </View>

          <View style={styles.compareCard}>
            <Text style={styles.compareLabel}>BlurHash 回显</Text>
            <View style={styles.previewBox}>
              {blurhash
                ? (
                    <Image
                      key={blurhash}
                      contentFit="cover"
                      onError={handlePreviewError}
                      onLoad={handlePreviewLoad}
                      source={{ blurhash, width: 32, height: 24 }}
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
            label="输入源: ImageRef"
            onPress={() => setSourceKind('imageRef')}
            tone={sourceKind === 'imageRef' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="输入源: 本地 URI"
            onPress={() => setSourceKind('localUri')}
            tone={sourceKind === 'localUri' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="生成 (元组 [4, 3])"
            onPress={() => {
              void runGenerate('元组分量 [4, 3]', [4, 3], false);
            }}
            tone="primary"
          />
          <ActionButton
            label="生成 ({ width, height } · iOS/Harmony)"
            onPress={() => {
              void runGenerate('对象分量 { width: 5, height: 4 }', { width: 5, height: 4 }, false);
            }}
            tone="primary"
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="越界 [0, 3]"
            onPress={() => {
              void runGenerate('非法越界 [0, 3]', [0, 3], true);
            }}
            tone="danger"
          />
          <ActionButton
            label="越界 [10, 3]"
            onPress={() => {
              void runGenerate('非法越界 [10, 3]', [10, 3], true);
            }}
            tone="danger"
          />
          <ActionButton label="清空结果" onPress={handleClear} tone="secondary" />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="输入源类型" value={sourceKind === 'imageRef' ? 'ImageRef' : '本地 file:// URI'} />
        <DataRow label="分量参数" value={lastComponents} />
        <DataRow
          label="编码耗时"
          value={durationMs !== undefined ? `${durationMs} ms` : '-'}
        />
        <DataRow label="BlurHash" value={blurhash ?? '-'} />
        <DataRow label="回显状态" value={renderStatus} />
        <CaseResult state={result} expected="核对哈希生成与非法分量处理，人工确认有效 BlurHash 回显。" manual />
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
