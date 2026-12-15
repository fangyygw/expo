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

type FailurePresetKey = 'notFound404' | 'invalidScheme' | 'unreachableHost';

type EventLogEntry = {
  seq: number;
  event: 'onLoadStart' | 'onLoad' | 'onDisplay' | 'onError' | 'onLoadEnd';
  timestamp: string;
  offsetMs: number;
  detail?: Record<string, unknown>;
};

const FAILURE_PRESETS: Record<FailurePresetKey, { label: string; uri: string }> = {
  notFound404: {
    label: '404 远程地址',
    uri: 'https://reactnative.dev/img/not-found-404.png',
  },
  invalidScheme: {
    label: '非法协议地址',
    uri: 'invalid-scheme://broken-host/image.png',
  },
  unreachableHost: {
    label: '不可达域名',
    uri: 'https://nonexistent.invalid/missing.png',
  },
};

function formatTime(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function getStatusMeta(phase: AsyncResultState['phase'], errorObserved: boolean): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success' && errorObserved) return { tone: 'success', text: '失败链符合预期' };
  if (phase === 'error') return { tone: 'danger', text: '已捕获 onError' };
  if (phase === 'running') return { tone: 'signal', text: '等待失败回调' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F05002() {
  const [selected, setSelected] = useState<FailurePresetKey>('notFound404');
  const [reloadKey, setReloadKey] = useState(0);
  const [events, setEvents] = useState<EventLogEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<AsyncResultState>({ phase: 'idle' });

  const startTimeRef = useRef<number>(Date.now());
  const eventsRef = useRef<EventLogEntry[]>([]);
  const errorObservedRef = useRef(false);

  const current = FAILURE_PRESETS[selected];

  const appendEvent = (
    eventName: EventLogEntry['event'],
    detail?: Record<string, unknown>,
    phase: AsyncResultState['phase'] = 'running'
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
    const chainMatches = sequence.join(',') === 'onLoadStart,onError,onLoadEnd';

    setResult({
      phase: eventName === 'onLoadEnd' && !chainMatches ? 'error' : phase,
      output: JSON.stringify(
        {
          preset: current.label,
          uri: current.uri,
          chainMatches,
          sequence,
          events: nextList,
        },
        null,
        2
      ),
    });
  };

  const triggerFailure = (key: FailurePresetKey) => {
    startTimeRef.current = Date.now();
    eventsRef.current = [];
    errorObservedRef.current = false;
    setSelected(key);
    setReloadKey(n => n + 1);
    setEvents([]);
    setErrorMessage(null);
    setResult({
      phase: 'running',
      output: `开始请求失败源: ${FAILURE_PRESETS[key].uri}`,
    });
  };

  const handleLoadStart = () => {
    startTimeRef.current = Date.now();
    appendEvent('onLoadStart', { uri: current.uri }, 'running');
  };

  const handleLoad = (event: ImageLoadEventData) => {
    appendEvent(
      'onLoad',
      {
        unexpected: true,
        width: event.source.width,
        height: event.source.height,
      },
      'error'
    );
  };

  const handleDisplay = () => {
    appendEvent('onDisplay', { unexpected: true }, 'error');
  };

  const handleError = (event: ImageErrorEventData) => {
    errorObservedRef.current = true;
    setErrorMessage(event.error);
    appendEvent('onError', { error: event.error }, 'running');
  };

  const handleLoadEnd = () => {
    appendEvent(
      'onLoadEnd',
      { completedAfterError: errorObservedRef.current },
      errorObservedRef.current ? 'success' : 'error'
    );
  };

  const status = getStatusMeta(result.phase, errorObservedRef.current);
  const sequenceText = events.length > 0
    ? events.map(item => item.event).join(' → ')
    : '-';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            404 远程地址测试需要网络连接；非法协议地址可离线直接验证失败事件链。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察默认 404 远程地址触发的失败加载事件链。</Text>
          <Text style={styles.specText}>2. 点击「非法协议地址」或「不可达域名」切换不同失败原因。</Text>
          <Text style={styles.specText}>3. 点击「重新触发」观察每次失败后的事件顺序与 error 详情。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 应用无闪退，按序触发 onLoadStart → onError → onLoadEnd。</Text>
          <Text style={styles.specText}>• 不会触发 onLoad / onDisplay，且 Result 展示具体 error 信息。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${selected}-${reloadKey}`}
            cachePolicy="none"
            contentFit="contain"
            onDisplay={handleDisplay}
            onError={handleError}
            onLoad={handleLoad}
            onLoadEnd={handleLoadEnd}
            onLoadStart={handleLoadStart}
            source={current.uri}
            style={styles.previewImage}
          />
          <Text style={styles.previewHint}>失败源预期不渲染图像，请关注下方事件链</Text>
        </View>

        <ActionRow>
          <ActionButton
            label={FAILURE_PRESETS.notFound404.label}
            onPress={() => triggerFailure('notFound404')}
            tone={selected === 'notFound404' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label={FAILURE_PRESETS.invalidScheme.label}
            onPress={() => triggerFailure('invalidScheme')}
            tone={selected === 'invalidScheme' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label={FAILURE_PRESETS.unreachableHost.label}
            onPress={() => triggerFailure('unreachableHost')}
            tone={selected === 'unreachableHost' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label="重新触发"
            onPress={() => triggerFailure(selected)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前失败源" value={current.label} />
        <DataRow label="请求地址" value={current.uri} />
        <DataRow label="事件触发顺序" value={sequenceText} />
        <DataRow label="error 详情" value={errorMessage ?? '-'} />
        <CaseResult state={result} expected="本次事件链严格为 onLoadStart → onError → onLoadEnd。" />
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
    height: 160,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    height: 110,
    width: '100%',
  },
  previewHint: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 4,
  },
});
