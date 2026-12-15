import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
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

type FeedItem = {
  blurhash: string;
  id: string;
  picsumId: number;
  title: string;
};

const FEED_ITEMS: FeedItem[] = [
  {
    blurhash: '|rF?hV%2WCj[ayj[a|j[az_NaeWBj@ayfRayfQfQM{M|azj[azf6fQfQfQIpWXofj[ayj[j[fQayWCoeoeaya}j[ayfQa{oLj?j[WVj[ayayj[fQoff7azayj[ayj[j[ayofayayayj[fQj[ayayj[ayfjj[j[ayjuayj[',
    id: 'cell-1',
    picsumId: 1015,
    title: '卡片 #1 · 山谷湖泊',
  },
  {
    blurhash: 'LGF5]+Yk^6#M@-5c,1J5@[or[Q6.',
    id: 'cell-2',
    picsumId: 1025,
    title: '卡片 #2 · 萌犬特写',
  },
  {
    blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4',
    id: 'cell-3',
    picsumId: 1043,
    title: '卡片 #3 · 森林远景',
  },
  {
    blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
    id: 'cell-4',
    picsumId: 1060,
    title: '卡片 #4 · 咖啡时光',
  },
];

const FALLBACK_ITEM: FeedItem = {
  blurhash: 'LGF5]+Yk^6#M@-5c,1J5@[or[Q6.',
  id: 'cell-1',
  picsumId: 1015,
  title: '卡片 #1 · 山谷湖泊',
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '新图已就绪' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载新图中（观察是否残留旧图）' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F04003() {
  const [itemIndex, setItemIndex] = useState<number>(0);
  const [enableRecyclingKey, setEnableRecyclingKey] = useState<boolean>(true);
  const [seq, setSeq] = useState<number>(1);
  const [timeline, setTimeline] = useState<string[]>([]);
  const startTimeRef = useRef<number>(Date.now());
  const [loadInfo, setLoadInfo] = useState<{
    durationMs?: number;
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const currentItem = FEED_ITEMS[itemIndex] ?? FALLBACK_ITEM;
  const activeUri = `https://picsum.photos/id/${currentItem.picsumId}/800/520?recycleSeq=${seq}`;
  const activeRecyclingKey = enableRecyclingKey ? `${currentItem.id}-seq-${seq}` : null;

  const pushLog = (entry: string) => {
    setTimeline(prev => [entry, ...prev].slice(0, 5));
  };

  const switchToItem = (nextIndex: number) => {
    const nextSeq = seq + 1;
    const nextItem = FEED_ITEMS[nextIndex] ?? FALLBACK_ITEM;
    const nextKey = enableRecyclingKey ? `${nextItem.id}-seq-${nextSeq}` : null;
    startTimeRef.current = Date.now();
    setItemIndex(nextIndex);
    setSeq(nextSeq);
    setLoadInfo({});
    pushLog(
      `切换 -> ${nextItem.title} | recyclingKey=${nextKey ?? 'null'}`
    );
    setResult({
      phase: 'running',
      output: JSON.stringify(
        {
          action: 'recycleCell',
          expectedBehavior: enableRecyclingKey
            ? '立即清空旧图并展示 BlurHash 占位图，待新图下载完成再替换'
            : '未设置 recyclingKey，新图到达前视图会继续保留上一张旧图（残影）',
          item: nextItem.title,
          recyclingKey: nextKey,
          uri: `https://picsum.photos/id/${nextItem.picsumId}/800/520?recycleSeq=${nextSeq}`,
        },
        null,
        2
      ),
    });
  };

  const handleToggleRecycling = (enabled: boolean) => {
    setEnableRecyclingKey(enabled);
    pushLog(`模式切换 -> ${enabled ? '开启 recyclingKey' : '关闭 recyclingKey (null)'}`);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'toggleRecyclingKey',
          enableRecyclingKey: enabled,
          recyclingKey: enabled ? `${currentItem.id}-seq-${seq}` : null,
        },
        null,
        2
      ),
    });
  };

  const handleNextCell = () => {
    const nextIndex = (itemIndex + 1) % FEED_ITEMS.length;
    switchToItem(nextIndex);
  };

  const handleLoadStart = () => {
    startTimeRef.current = Date.now();
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    const info = {
      durationMs,
      height: event.source.height,
      width: event.source.width,
    };
    setLoadInfo(info);
    pushLog(`onLoad -> ${currentItem.title} (${durationMs}ms)`);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          cacheType: event.cacheType,
          enableRecyclingKey,
          event: 'onLoad',
          item: currentItem.title,
          recyclingKey: activeRecyclingKey,
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    const durationMs = Date.now() - startTimeRef.current;
    pushLog(`onError -> ${currentItem.title}: ${event.error}`);
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          durationMs,
          enableRecyclingKey,
          error: event.error,
          event: 'onError',
          item: currentItem.title,
          recyclingKey: activeRecyclingKey,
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
            设备需连接网络。通过同一复用的 Image 实例（不改变 React key）+ cachePolicy=&quot;none&quot;
            + 唯一查询参数 + BlurHash placeholder 模拟列表 Cell 复用场景。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 保持「开启 recyclingKey」，等待当前图片加载完成后点击「模拟列表复用：下一张」，观察切换瞬间是否立即切回 BlurHash 占位图。
          </Text>
          <Text style={styles.specText}>
            2. 切换至「关闭 recyclingKey (null)」，再次点击「模拟列表复用：下一张」，对比加载期间旧图是否停留在屏幕上形成复用残影。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 开启 recyclingKey 时，recyclingKey 变化瞬间立即清空上一张旧图并显示 BlurHash 占位图，彻底避免列表复用残影。
          </Text>
          <Text style={styles.specText}>
            • 关闭 recyclingKey（传入 null）时，新图下载完成前视图保留旧图内容，两者行为对比清晰可见。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <View style={styles.cellHeader}>
            <Text style={styles.cellTitle}>{currentItem.title}</Text>
            <Text style={styles.cellBadge}>
              {enableRecyclingKey ? 'recyclingKey: ON' : 'recyclingKey: OFF'}
            </Text>
          </View>
          <Image
            cachePolicy="none"
            contentFit="cover"
            onError={handleError}
            onLoad={handleLoad}
            onLoadStart={handleLoadStart}
            placeholder={{ blurhash: currentItem.blurhash }}
            placeholderContentFit="cover"
            recyclingKey={activeRecyclingKey}
            source={{ uri: activeUri }}
            style={styles.previewImage}
          />
          <Text style={styles.caption}>
            同一复用 Image 实例 · recyclingKey={activeRecyclingKey ?? 'null'}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>recyclingKey 对比开关</Text>
        <ActionRow>
          <ActionButton
            label="开启 recyclingKey（防残影）"
            onPress={() => handleToggleRecycling(true)}
            tone={enableRecyclingKey ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="关闭 recyclingKey (null)"
            onPress={() => handleToggleRecycling(false)}
            tone={!enableRecyclingKey ? 'danger' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>模拟列表复用切换图片源</Text>
        <ActionRow>
          <ActionButton
            label="模拟列表复用：下一张 →"
            onPress={handleNextCell}
            tone="primary"
          />
          {FEED_ITEMS.map((item, idx) => (
            <ActionButton
              key={item.id}
              label={`#${idx + 1}`}
              onPress={() => switchToItem(idx)}
              tone={itemIndex === idx ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="recyclingKey 开关" value={enableRecyclingKey ? '已开启' : '已关闭 (null)'} />
        <DataRow label="当前 recyclingKey" value={activeRecyclingKey ?? 'null'} />
        <DataRow label="当前卡片" value={currentItem.title} />
        <DataRow
          label="最近加载耗时"
          value={loadInfo.durationMs !== undefined ? `${loadInfo.durationMs} ms` : '-'}
        />
        <DataRow
          label="最近记录"
          value={timeline.length > 0 ? timeline[0] ?? '-' : '-'}
        />
        <CaseResult state={result} expected="人工对比 recyclingKey 启停时的旧图保留、清空与占位行为。" manual />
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
    padding: 12,
  },
  cellHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cellTitle: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  cellBadge: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '600',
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
