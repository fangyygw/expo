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
} from '@/src/ui';

type PriorityKey = 'high' | 'normal' | 'low' | 'null';
type PriorityProp = ImageProps['priority'];

type PrioritySlot = {
  accent: string;
  id: PriorityKey;
  label: string;
  picsumId: number;
  priority: PriorityProp;
};

type SlotRecord = {
  cacheType?: string;
  durationMs?: number;
  error?: string;
  height?: number;
  order?: number;
  status: 'loading' | 'loaded' | 'error';
  width?: number;
};

const SLOTS: PrioritySlot[] = [
  {
    accent: '#DC2626',
    id: 'high',
    label: 'priority="high"',
    picsumId: 1011,
    priority: 'high',
  },
  {
    accent: '#2563EB',
    id: 'normal',
    label: 'priority="normal"',
    picsumId: 1019,
    priority: 'normal',
  },
  {
    accent: '#059669',
    id: 'low',
    label: 'priority="low"',
    picsumId: 1035,
    priority: 'low',
  },
  {
    accent: '#6B7280',
    id: 'null',
    label: 'priority={null}',
    picsumId: 1039,
    priority: null,
  },
];

function createInitialRecords(): Record<PriorityKey, SlotRecord> {
  return {
    high: { status: 'loading' },
    low: { status: 'loading' },
    normal: { status: 'loading' },
    null: { status: 'loading' },
  };
}

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '全部并发加载完成' };
  if (phase === 'error') return { tone: 'danger', text: '存在加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '并发下载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F04004() {
  const [round, setRound] = useState<number>(1);
  const [batchToken, setBatchToken] = useState<number>(() => Date.now());
  const [records, setRecords] = useState<Record<PriorityKey, SlotRecord>>(createInitialRecords);
  const [completionOrder, setCompletionOrder] = useState<PriorityKey[]>([]);
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'running',
    output: '第 1 轮并发请求已发出，等待 4 张未缓存远程图回调 onLoad...',
  });

  const activeRoundRef = useRef<number>(1);
  const batchStartRef = useRef<number>(Date.now());
  const orderCounterRef = useRef<number>(0);

  const summarizeResult = (
    nextRecords: Record<PriorityKey, SlotRecord>,
    nextOrder: PriorityKey[],
    currentRound: number
  ) => {
    const statuses = SLOTS.map(slot => nextRecords[slot.id].status);
    const hasError = statuses.includes('error');
    const allFinished = statuses.every(s => s !== 'loading');

    const phase: AsyncResultState['phase'] = allFinished
      ? hasError
        ? 'error'
        : 'success'
      : 'running';

    setResult({
      phase,
      output: JSON.stringify(
        {
          completionOrder: nextOrder,
          round: currentRound,
          slots: SLOTS.map(slot => ({
            cacheType: nextRecords[slot.id].cacheType,
            durationMs: nextRecords[slot.id].durationMs,
            error: nextRecords[slot.id].error,
            order: nextRecords[slot.id].order,
            priority: slot.id,
            status: nextRecords[slot.id].status,
          })),
        },
        null,
        2
      ),
    });
  };

  const handleConcurrentReload = () => {
    const nextRound = round + 1;
    const now = Date.now();
    activeRoundRef.current = nextRound;
    batchStartRef.current = now;
    orderCounterRef.current = 0;

    setRound(nextRound);
    setBatchToken(now);
    setRecords(createInitialRecords());
    setCompletionOrder([]);
    setResult({
      phase: 'running',
      output: `第 ${nextRound} 轮并发重载已启动（cachePolicy="none"，4 张独立远程图同时发起）...`,
    });
  };

  const handleSlotLoad = (slotId: PriorityKey, slotRound: number, event: ImageLoadEventData) => {
    if (slotRound !== activeRoundRef.current) return;
    const durationMs = Date.now() - batchStartRef.current;
    orderCounterRef.current += 1;
    const order = orderCounterRef.current;

    setRecords((prev) => {
      const next: Record<PriorityKey, SlotRecord> = {
        ...prev,
        [slotId]: {
          cacheType: event.cacheType,
          durationMs,
          height: event.source.height,
          order,
          status: 'loaded',
          width: event.source.width,
        },
      };
      setCompletionOrder((prevOrder) => {
        const nextOrder = prevOrder.includes(slotId) ? prevOrder : [...prevOrder, slotId];
        summarizeResult(next, nextOrder, slotRound);
        return nextOrder;
      });
      return next;
    });
  };

  const handleSlotError = (slotId: PriorityKey, slotRound: number, event: ImageErrorEventData) => {
    if (slotRound !== activeRoundRef.current) return;
    const durationMs = Date.now() - batchStartRef.current;

    setRecords((prev) => {
      const next: Record<PriorityKey, SlotRecord> = {
        ...prev,
        [slotId]: {
          durationMs,
          error: event.error,
          status: 'error',
        },
      };
      summarizeResult(next, completionOrder, slotRound);
      return next;
    });
  };

  const status = getStatusMeta(result.phase);
  const orderSummary = completionOrder.length > 0
    ? completionOrder.map((id, idx) => `#${idx + 1} ${id}`).join(' → ')
    : '等待回调...';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            设备已连接网络。4 张不同远程大图均配置 cachePolicy=&quot;none&quot; 与唯一轮次查询参数，避免命中磁盘/内存缓存。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 进入页面观察同屏 4 张图片分别以 priority=&apos;high&apos; / &apos;normal&apos; / &apos;low&apos; / null 并发加载。
          </Text>
          <Text style={styles.specText}>
            2. 多次点击「一键并发重载 4 图」，观察各卡片角标记录的完成顺序（#1 ~ #4）与耗时（ms）。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 4 种 priority 传参（含 null）均能正常发起并完成加载，无异常或卡死。
          </Text>
          <Text style={styles.specText}>
            • priority 为尽力调度提示（best-effort），通常 high 优先级倾向优先调度；底部 Result 完整记录每张图的完成次序与耗时。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.grid}>
          {SLOTS.map((slot) => {
            const rec = records[slot.id];
            const uri = `https://picsum.photos/id/${slot.picsumId}/800/600?prio=${slot.id}&r=${round}&t=${batchToken}`;
            const badgeText = rec.status === 'loaded' && rec.order !== undefined
              ? `#${rec.order} · ${rec.durationMs ?? 0}ms`
              : rec.status === 'error'
                ? '失败'
                : '加载中...';

            return (
              <View key={slot.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={[styles.dot, { backgroundColor: slot.accent }]} />
                  <Text numberOfLines={1} style={styles.cardTitle}>
                    {slot.label}
                  </Text>
                </View>
                <Image
                  key={`${slot.id}-${round}-${batchToken}`}
                  cachePolicy="none"
                  contentFit="cover"
                  onError={event => handleSlotError(slot.id, round, event)}
                  onLoad={event => handleSlotLoad(slot.id, round, event)}
                  priority={slot.priority}
                  source={{ uri }}
                  style={styles.cardImage}
                />
                <Text style={styles.cardMeta}>{badgeText}</Text>
              </View>
            );
          })}
        </View>

        <ActionRow>
          <ActionButton
            label={`一键并发重载 4 图（当前第 ${round} 轮）`}
            onPress={handleConcurrentReload}
            tone="primary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="并发轮次" value={`第 ${round} 轮`} />
        <DataRow label="完成顺序" value={orderSummary} />
        {SLOTS.map((slot) => {
          const rec = records[slot.id];
          const val = rec.status === 'loaded'
            ? `#${rec.order ?? '-'} · ${rec.durationMs ?? '-'} ms (${rec.width ?? '?'}×${rec.height ?? '?'})`
            : rec.status === 'error'
              ? `错误: ${rec.error ?? 'unknown'}`
              : '加载中...';
          return <DataRow key={slot.id} label={slot.label} value={val} />;
        })}
        <CaseResult state={result} expected="本轮四个 priority 槽位均收到 onLoad，记录各槽位的完成顺序与耗时。" />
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    gap: 6,
    padding: 8,
    width: '48%',
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  cardTitle: {
    color: '#111827',
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  cardImage: {
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    height: 110,
    width: '100%',
  },
  cardMeta: {
    color: '#4B5563',
    fontSize: 11,
    fontWeight: '600',
  },
});
