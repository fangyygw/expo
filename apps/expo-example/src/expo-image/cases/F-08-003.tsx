import { CaseResult, type CaseResultState } from '@/src/registry';
import { Image, type ImageRef, useImage } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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

type SourceKey = 'invalid404' | 'invalidScheme' | 'validRemote' | 'validLocal';

const SOURCES: Record<SourceKey, { label: string; source: string | number; expectFailure: boolean }> = {
  invalid404: {
    label: '失败地址 (404)',
    source: 'https://reactnative.dev/img/not-found-404.png',
    expectFailure: true,
  },
  invalidScheme: {
    label: '非法协议地址',
    source: 'invalid-scheme://broken-host/missing.png',
    expectFailure: true,
  },
  validRemote: {
    label: '有效远程图',
    source: 'https://reactnative.dev/img/tiny_logo.png',
    expectFailure: false,
  },
  validLocal: {
    label: '有效本地图 (sample.png)',
    source: samplePng,
    expectFailure: false,
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '加载成功' };
  if (phase === 'error') return { tone: 'danger', text: 'onError 已捕获' };
  if (phase === 'running') return { tone: 'signal', text: '加载 / 重试中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F08003() {
  const [sourceKey, setSourceKey] = useState<SourceKey>('invalid404');
  const [retryCount, setRetryCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [hasRetryFn, setHasRetryFn] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [validRef, setValidRef] = useState<ImageRef | null>(null);
  const [result, setResult] = useState<CaseResultState>({
    phase: 'running',
    output: '正在请求失败地址 (404)，等待 onError(error, retry) 回调...',
  });

  const retryFnRef = useRef<(() => void) | null>(null);
  const lastSeenRef = useRef<ImageRef | null>(null);
  const retryCountRef = useRef(0);
  const errorCountRef = useRef(0);

  const current = SOURCES[sourceKey];

  const imageRef = useImage(current.source, {
    onError(error, retry) {
      retryFnRef.current = retry;
      const nextErrorCount = errorCountRef.current + 1;
      errorCountRef.current = nextErrorCount;

      const errText = error instanceof Error ? error.message : String(error);
      setErrorCount(nextErrorCount);
      setHasRetryFn(typeof retry === 'function');
      setLastError(errText);
      setValidRef(null);

      setResult({
        phase: (sourceKey === 'invalid404' || sourceKey === 'invalidScheme') && typeof retry === 'function' ? 'success' : 'error',
        output: JSON.stringify(
          {
            callback: 'onError(error, retry)',
            source: current.label,
            errorCount: nextErrorCount,
            retryCount: retryCountRef.current,
            retryIsFunction: typeof retry === 'function',
            errorMessage: errText,
            errorDetail: formatError(error),
          },
          null,
          2
        ),
      });
    },
  });

  useEffect(() => {
    if (!imageRef || imageRef === lastSeenRef.current) {
      return;
    }
    lastSeenRef.current = imageRef;
    retryFnRef.current = null;
    setHasRetryFn(false);
    setValidRef(imageRef);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          status: 'loaded',
          source: current.label,
          retryCount: retryCountRef.current,
          errorCount: errorCountRef.current,
          imageRef: {
            width: imageRef.width,
            height: imageRef.height,
            scale: imageRef.scale,
            nativeRefType: imageRef.nativeRefType,
          },
        },
        null,
        2
      ),
    });
  }, [imageRef, current.label]);

  const handleSelectSource = (key: SourceKey) => {
    // useImage keeps the same request for an unchanged URI. Preserve its retry callback.
    if (key === sourceKey) return;
    retryFnRef.current = null;
    setSourceKey(key);
    setHasRetryFn(false);
    setValidRef(null);
    setResult({
      phase: 'running',
      output: `切换地址 -> ${SOURCES[key].label}，开始加载...`,
    });
  };

  const handleRetry = () => {
    if (!retryFnRef.current) {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: '当前未捕获到可用的 retry 函数，请先触发一次失败加载。',
      });
      return;
    }
    const nextRetry = retryCountRef.current + 1;
    retryCountRef.current = nextRetry;
    setRetryCount(nextRetry);
    setResult({
      phase: 'running',
      output: `已调用 retry()（第 ${nextRetry} 次重试），等待回调结果...`,
    });
    retryFnRef.current();
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            404 与有效远程图需设备联网；非法协议地址与有效本地图 sample.png 可离线验证。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 进入页面观察默认 404 地址触发 useImage 的 onError(error, retry)，确认捕获到 error 与 retry 函数。
          </Text>
          <Text style={styles.specText}>2. 点击「调用 retry()」，验证重试次数与 onError 回调次数同步递增。</Text>
          <Text style={styles.specText}>3. 切换「非法协议地址」验证另一类失败，再切至「有效远程图」或「有效本地图」验证正常恢复渲染。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 失败地址不会导致未捕获异常或崩溃，onError 收到 Error 对象与可执行 retry 函数。</Text>
          <Text style={styles.specText}>• 调用 retry() 会重新发起加载并再次触发回调；切换至有效地址后图像正常渲染。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          {validRef
            ? (
                <Image
                  contentFit="contain"
                  source={validRef}
                  style={styles.previewImage}
                />
              )
            : (
                <Text style={styles.placeholderText}>
                  {result.phase === 'error'
                    ? '加载失败，已保存 retry() 供重试'
                    : '等待加载结果...'}
                </Text>
              )}
        </View>

        <ActionRow>
          <ActionButton
            label={SOURCES.invalid404.label}
            onPress={() => handleSelectSource('invalid404')}
            tone={sourceKey === 'invalid404' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label={SOURCES.invalidScheme.label}
            onPress={() => handleSelectSource('invalidScheme')}
            tone={sourceKey === 'invalidScheme' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label={SOURCES.validRemote.label}
            onPress={() => handleSelectSource('validRemote')}
            tone={sourceKey === 'validRemote' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={SOURCES.validLocal.label}
            onPress={() => handleSelectSource('validLocal')}
            tone={sourceKey === 'validLocal' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            disabled={!hasRetryFn}
            label={`调用 retry()（已重试 ${retryCount} 次）`}
            onPress={handleRetry}
            tone="primary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前地址" value={current.label} />
        <DataRow label="已捕获 retry 函数" value={String(hasRetryFn)} />
        <DataRow label="onError 累计次数" value={String(errorCount)} />
        <DataRow label="retry() 调用次数" value={String(retryCount)} />
        <DataRow label="最近错误信息" value={lastError ?? '-'} />
        <CaseResult state={result} expected="核对失败与重试回调，人工确认换有效地址后恢复显示。" manual />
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
    height: 170,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  placeholderText: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
  },
});
