import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps,
} from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

type CachePolicyValue = NonNullable<ImageProps['cachePolicy']>;

type LoadRecord = {
  seq: number;
  policy: CachePolicyValue;
  cacheType: ImageLoadEventData['cacheType'];
  durationMs: number;
  size: string;
};

const TEST_IMAGE_URL = 'https://reactnative.dev/img/tiny_logo.png';
const POLICIES: CachePolicyValue[] = ['none', 'disk', 'memory', 'memory-disk'];

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '执行完成' };
  if (phase === 'error') return { tone: 'danger', text: '执行失败' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F09001() {
  const [policy, setPolicy] = useState<CachePolicyValue>('disk');
  const [reloadKey, setReloadKey] = useState(0);
  const [records, setRecords] = useState<LoadRecord[]>([]);
  const [lastInfo, setLastInfo] = useState<{
    cacheType?: ImageLoadEventData['cacheType'];
    width?: number;
    height?: number;
    durationMs?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });
  const startTimeRef = useRef<number>(Date.now());
  const seqRef = useRef<number>(0);

  const triggerReload = (nextPolicy: CachePolicyValue, reason: string) => {
    startTimeRef.current = Date.now();
    setPolicy(nextPolicy);
    setReloadKey(n => n + 1);
    setResult({
      phase: 'running',
      output: `${reason} -> cachePolicy="${nextPolicy}"`,
    });
  };

  const handleClearCache = async (target: 'memory' | 'disk' | 'all') => {
    setResult({
      phase: 'running',
      output: `正在清理缓存 (${target})...`,
    });
    try {
      const clearResult: Record<string, boolean> = {};
      if (target === 'memory' || target === 'all') {
        clearResult.memoryCleared = await Image.clearMemoryCache();
      }
      if (target === 'disk' || target === 'all') {
        clearResult.diskCleared = await Image.clearDiskCache();
      }
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'clearCache',
            target,
            ...clearResult,
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({
        phase: 'error',
        output: formatError(error),
      });
    }
  };

  const handleLoadStart = () => {
    startTimeRef.current = Date.now();
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    const nextSeq = seqRef.current + 1;
    seqRef.current = nextSeq;
    const size = `${event.source.width} × ${event.source.height}`;
    const entry: LoadRecord = {
      seq: nextSeq,
      policy,
      cacheType: event.cacheType,
      durationMs,
      size,
    };

    setLastInfo({
      cacheType: event.cacheType,
      width: event.source.width,
      height: event.source.height,
      durationMs,
    });
    setRecords(prev => [entry, ...prev].slice(0, 6));
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          ...entry,
          url: event.source.url || TEST_IMAGE_URL,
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
          policy,
          url: TEST_IMAGE_URL,
          error: event.error,
        },
        null,
        2
      ),
    });
  };

  const status = getStatusMeta(result.phase);
  const historySummary = records.length > 0
    ? records.map(item => `#${item.seq}[${item.policy}->${item.cacheType}]`).join(' | ')
    : '-';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            设备已连接网络，可正常访问测试远程图片地址 {TEST_IMAGE_URL}。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 先点击「清空全部缓存」，选择 cachePolicy=&quot;none&quot; 并连续点击「重新加载」，观察每次 cacheType。
          </Text>
          <Text style={styles.specText}>
            2. 清空缓存后切换到 &quot;disk&quot;，首次加载后再次「重新加载」，观察 cacheType 从 none 变为 disk。
          </Text>
          <Text style={styles.specText}>
            3. 清空缓存后切换到 &quot;memory&quot;，连续「重新加载」，观察 cacheType 变为 memory；点击「仅清内存」后再加载观察未命中。
          </Text>
          <Text style={styles.specText}>
            4. 切换到 &quot;memory-disk&quot;，首次加载后「重新加载」命中 memory，「仅清内存」后再加载回退命中 disk。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• none 策略每次均不命中缓存（cacheType=&quot;none&quot;）。</Text>
          <Text style={styles.specText}>• disk 策略二次加载命中磁盘缓存（cacheType=&quot;disk&quot;）。</Text>
          <Text style={styles.specText}>• memory 策略二次加载命中内存缓存（cacheType=&quot;memory&quot;）。</Text>
          <Text style={styles.specText}>• memory-disk 策略优先命中 memory，清理内存后可回退命中 disk。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${policy}-${reloadKey}`}
            cachePolicy={policy}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            onLoadStart={handleLoadStart}
            source={TEST_IMAGE_URL}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          {POLICIES.map(item => (
            <ActionButton
              key={item}
              label={`policy: ${item}`}
              onPress={() => triggerReload(item, '切换策略')}
              tone={policy === item ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="重新加载"
            onPress={() => triggerReload(policy, '重新加载')}
            tone="primary"
          />
          <ActionButton
            label="仅清内存"
            onPress={() => {
              void handleClearCache('memory');
            }}
            tone="secondary"
          />
          <ActionButton
            label="仅清磁盘"
            onPress={() => {
              void handleClearCache('disk');
            }}
            tone="secondary"
          />
          <ActionButton
            label="清空全部缓存"
            onPress={() => {
              void handleClearCache('all');
            }}
            tone="danger"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前 cachePolicy" value={policy} />
        <DataRow label="最近 cacheType" value={lastInfo.cacheType ?? '-'} />
        <DataRow
          label="图片尺寸"
          value={
            lastInfo.width && lastInfo.height ? `${lastInfo.width} × ${lastInfo.height}` : '-'
          }
        />
        <DataRow
          label="加载耗时"
          value={lastInfo.durationMs !== undefined ? `${lastInfo.durationMs} ms` : '-'}
        />
        <DataRow label="最近记录" value={historySummary} />
        <CaseResult state={result} expected="按各策略记录的 onLoad.cacheType 核对首次、二次加载与清理后的命中。" manual />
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
});
