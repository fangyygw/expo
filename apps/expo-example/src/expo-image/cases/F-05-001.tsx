import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProgressEventData,
} from 'expo-image';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type SourceKey = 'remotePhoto' | 'remoteLogo' | 'localSample';

type EventLogEntry = {
  seq: number;
  event: 'onLoadStart' | 'onProgress' | 'onLoad' | 'onDisplay' | 'onLoadEnd' | 'onError';
  timestamp: string;
  offsetMs: number;
  detail?: Record<string, unknown>;
};

const SOURCE_MAP: Record<
  SourceKey,
  { label: string; source: string | number; cachePolicy: 'none' | 'memory-disk' }
> = {
  remotePhoto: {
    label: '远程图 (picsum / 无缓存)',
    source: 'https://picsum.photos/id/237/400/300',
    cachePolicy: 'none',
  },
  remoteLogo: {
    label: '远程图 (RN Logo)',
    source: 'https://reactnative.dev/img/tiny_logo.png',
    cachePolicy: 'none',
  },
  localSample: {
    label: '本地图 (sample.png)',
    source: samplePng,
    cachePolicy: 'memory-disk',
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '事件链已完成' };
  if (phase === 'error') return { tone: 'danger', text: '加载出错' };
  if (phase === 'running') return { tone: 'signal', text: '观测事件中' };
  return { tone: 'neutral', text: '待触发' };
}

function formatTime(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

export default function F05001() {
  const [selected, setSelected] = useState<SourceKey>('remotePhoto');
  const [reloadKey, setReloadKey] = useState(0);
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [loadSummary, setLoadSummary] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    progressCount: number;
  }>({ progressCount: 0 });
  const [result, setResult] = useState<AsyncResultState>({ phase: 'idle' });

  const startTimeRef = useRef<number>(Date.now());
  const eventsRef = useRef<EventLogEntry[]>([]);
  const hasErrorRef = useRef(false);

  const current = SOURCE_MAP[selected];

  const appendEvent = (
    eventName: EventLogEntry['event'],
    detail?: Record<string, unknown>,
    nextPhase?: AsyncResultState['phase']
  ) => {
    const now = new Date();
    const entry: EventLogEntry = {
      seq: eventsRef.current.length + 1,
      event: eventName,
      timestamp: formatTime(now),
      offsetMs: Math.max(0, now.getTime() - startTimeRef.current),
      ...(detail ? { detail } : {}),
    };
    const nextList = [...eventsRef.current, entry];
    eventsRef.current = nextList;
    setEvents(nextList);

    const sequence = nextList.map(item => item.event);
    const orderedEvents = sequence.filter(event => event !== 'onProgress').join(',');
    const loadIndex = sequence.indexOf('onLoad');
    const progressInOrder = sequence.every((event, index) => event !== 'onProgress' || (index > 0 && index < loadIndex));
    const hasLoadEnd = sequence.includes('onLoadEnd');
    const hasDisplay = sequence.includes('onDisplay');
    const validChains = new Set([
      'onLoadStart,onLoad,onDisplay,onLoadEnd',
      'onLoadStart,onLoad,onLoadEnd,onDisplay',
      'onLoadStart,onDisplay,onLoad,onLoadEnd',
    ]);
    // A synchronous Glide memory hit can deliver the display event before
    // the queued start event. This exception does not apply to a network load.
    const cachedAndroidDisplay = Platform.OS === 'android'
      && selected === 'localSample'
      && nextList.find(item => item.event === 'onLoad')?.detail?.cacheType === 'memory'
      && sequence.join(',') === 'onDisplay,onLoadStart,onLoad,onLoadEnd';
    const chainMatches = (validChains.has(orderedEvents) && progressInOrder) || cachedAndroidDisplay;
    let phase: AsyncResultState['phase'];
    if (hasErrorRef.current || eventName === 'onError') {
      phase = 'error';
    } else if (hasLoadEnd && hasDisplay) {
      phase = chainMatches ? 'success' : 'error';
    } else if (
      hasLoadEnd
      && orderedEvents !== 'onLoadStart,onLoad,onLoadEnd'
    ) {
      phase = 'error';
    } else {
      phase = nextPhase ?? 'running';
    }

    setResult({
      phase,
      output: JSON.stringify(
        {
          source: current.label,
          cachePolicy: current.cachePolicy,
          sequence,
          events: nextList,
        },
        null,
        2
      ),
    });
  };

  const triggerReload = (key: SourceKey) => {
    startTimeRef.current = Date.now();
    eventsRef.current = [];
    hasErrorRef.current = false;
    setSelected(key);
    setReloadKey(n => n + 1);
    setEvents([]);
    setLoadSummary({ progressCount: 0 });
    setResult({
      phase: 'running',
      output: `准备加载 ${SOURCE_MAP[key].label}，等待事件回调...`,
    });
  };

  const handleLoadStart = () => {
    startTimeRef.current = Date.now();
    appendEvent('onLoadStart', { source: current.label }, 'running');
  };

  const handleProgress = (event: ImageProgressEventData) => {
    const percent = event.total > 0
      ? Math.round((event.loaded / event.total) * 100)
      : null;
    setLoadSummary(prev => ({
      ...prev,
      progressCount: prev.progressCount + 1,
    }));
    appendEvent(
      'onProgress',
      {
        loaded: event.loaded,
        total: event.total,
        percent: percent !== null ? `${percent}%` : 'unknown',
      },
      'running'
    );
  };

  const handleLoad = (event: ImageLoadEventData) => {
    setLoadSummary(prev => ({
      ...prev,
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
    }));
    appendEvent(
      'onLoad',
      {
        cacheType: event.cacheType,
        width: event.source.width,
        height: event.source.height,
        mediaType: event.source.mediaType,
        isAnimated: event.source.isAnimated ?? false,
        url: event.source.url,
      }
    );
  };

  const handleDisplay = () => {
    appendEvent('onDisplay', { rendered: true });
  };

  const handleError = (event: ImageErrorEventData) => {
    hasErrorRef.current = true;
    appendEvent('onError', { error: event.error }, 'error');
  };

  const handleLoadEnd = () => {
    appendEvent('onLoadEnd', { completed: true });
  };

  const status = getStatusMeta(result.phase);
  const sequenceText = events.length > 0
    ? events.map(item => item.event).join(' → ')
    : '-';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            加载远程图片需设备具备网络连接；本地图 sample.png 可离线测试。远程图默认设置 cachePolicy=&quot;none&quot; 便于触发 onProgress。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察默认远程图触发的完整事件链与时间戳。</Text>
          <Text style={styles.specText}>2. 点击「远程图 (RN Logo)」或「本地图 (sample.png)」切换图片来源。</Text>
          <Text style={styles.specText}>3. 点击「重新触发」清空记录并再次观测完整回调顺序与参数。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 加载依次开始、成功、结束。进度事件可以没有或有多次，显示事件在不同平台可能先于成功或晚于结束。
          </Text>
          <Text style={styles.specText}>
            • 本地图应各收到一次开始、成功、显示和结束事件。Android 本地图命中内存缓存时，显示事件可能最先送达。重复回调判为失败。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${selected}-${reloadKey}`}
            cachePolicy={current.cachePolicy}
            contentFit="contain"
            onDisplay={handleDisplay}
            onError={handleError}
            onLoad={handleLoad}
            onLoadEnd={handleLoadEnd}
            onLoadStart={handleLoadStart}
            onProgress={handleProgress}
            source={current.source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="远程图 (picsum)"
            onPress={() => triggerReload('remotePhoto')}
            tone={selected === 'remotePhoto' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="远程图 (RN Logo)"
            onPress={() => triggerReload('remoteLogo')}
            tone={selected === 'remoteLogo' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="本地图 (sample.png)"
            onPress={() => triggerReload('localSample')}
            tone={selected === 'localSample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新触发"
            onPress={() => triggerReload(selected)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前图片源" value={current.label} />
        <DataRow label="事件触发顺序" value={sequenceText} />
        <DataRow label="事件总次数" value={String(events.length)} />
        <DataRow label="onProgress 次数" value={String(loadSummary.progressCount)} />
        <DataRow
          label="onLoad 尺寸 / 缓存"
          value={
            loadSummary.width && loadSummary.height
              ? `${loadSummary.width} × ${loadSummary.height} (${loadSummary.cacheType ?? '-'})`
              : '-'
          }
        />
        <CaseResult state={result} expected="开始、成功和结束事件顺序正确，显示事件仅一次。进度可选；Android 本地图内存命中时允许显示事件先到。" />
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
