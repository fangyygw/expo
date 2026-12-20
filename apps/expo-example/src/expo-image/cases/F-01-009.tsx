import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps,
} from 'expo-image';
import { useState } from 'react';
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

type EdgeCaseKey = 'validSample' | 'nullSource' | 'corruptedBase64' | 'sfSymbol' | 'invalidProtocol';

const EDGE_CASES: Record<
  EdgeCaseKey,
  {
    description: string;
    label: string;
    source: ImageProps['source'];
    sourceText: string;
  }
> = {
  validSample: {
    description: '正常本地基线图，用于验证切到 null 后画面可被清空',
    label: '正常基线 (sample.png)',
    source: samplePng,
    sourceText: `samplePng (moduleId=${samplePng})`,
  },
  nullSource: {
    description: '传入 source={null}，预期清空图片显示且不触发崩溃',
    label: '空源 (null)',
    source: null,
    sourceText: 'null',
  },
  corruptedBase64: {
    description: '传入损坏的 base64 Data URI，预期触发 onError 且不崩溃',
    label: '损坏 Base64 URI',
    source: { uri: 'data:image/png;base64,!!!NOT_VALID_BASE64_IMAGE_DATA===' },
    sourceText: 'data:image/png;base64,!!!NOT_VALID_BASE64_IMAGE_DATA===',
  },
  sfSymbol: {
    description: '传入 iOS 专属 SF Symbol，非 iOS 平台应安全触发错误或忽略且不崩溃',
    label: 'sf:star.fill 符号',
    source: 'sf:star.fill',
    sourceText: 'sf:star.fill',
  },
  invalidProtocol: {
    description: '传入未注册的非法协议 URI，预期安全触发 onError 回调',
    label: '非法协议 URI',
    source: 'invalid://not-supported/a.png',
    sourceText: 'invalid://not-supported/a.png',
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '边界行为正常' };
  if (phase === 'error') return { tone: 'danger', text: '已捕获 onError' };
  if (phase === 'running') return { tone: 'signal', text: '测试中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01009() {
  const [caseKey, setCaseKey] = useState<EdgeCaseKey>('nullSource');
  const [reloadKey, setReloadKey] = useState(0);
  const [lastEvent, setLastEvent] = useState<string>('-');
  const [errorCount, setErrorCount] = useState(0);
  const [lastError, setLastError] = useState<string>('-');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'success',
    output: JSON.stringify(
      {
        caseKey: 'nullSource',
        source: null,
        note: '当前为空源（null），预览区应保持空白且无报错。',
      },
      null,
      2
    ),
  });

  const current = EDGE_CASES[caseKey];

  const handleSelect = (nextKey: EdgeCaseKey) => {
    setCaseKey(nextKey);
    setReloadKey(n => n + 1);
    setLastError('-');
    if (nextKey === 'nullSource') {
      setLastEvent('clear (source=null)');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            caseKey: nextKey,
            source: null,
            note: '已将 source 置为 null，验证视图安全清空且不崩溃。',
          },
          null,
          2
        ),
      });
      return;
    }

    setLastEvent('triggered');
    setResult({
      phase: 'running',
      output: `开始测试 ${EDGE_CASES[nextKey].label} -> ${EDGE_CASES[nextKey].sourceText}`,
    });
  };

  const handleLoadStart = () => {
    setLastEvent('onLoadStart');
  };

  const handleLoad = (event: ImageLoadEventData) => {
    setLastEvent('onLoad');
    const shouldFail =
      caseKey === 'corruptedBase64' ||
      caseKey === 'invalidProtocol' ||
      (caseKey === 'sfSymbol' && Platform.OS !== 'ios');
    setResult({
      phase: shouldFail ? 'error' : 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          caseKey,
          platform: Platform.OS,
          source: current.sourceText,
          width: event.source.width,
          height: event.source.height,
          cacheType: event.cacheType,
          ...(shouldFail
            ? { reason: '异常或平台不支持的源不应触发成功加载' }
            : {}),
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    setLastEvent('onError');
    setErrorCount(n => n + 1);
    setLastError(event.error);
    setResult({
      phase:
        caseKey === 'corruptedBase64' ||
        caseKey === 'invalidProtocol' ||
        (caseKey === 'sfSymbol' && Platform.OS !== 'ios')
          ? 'success'
          : 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          caseKey,
          source: current.sourceText,
          error: event.error,
          note: '异常源已被安全捕获，应用未发生崩溃。',
        },
        null,
        2
      ),
    });
  };

  const handleLoadEnd = () => {
    setLastEvent(prev => `${prev} -> onLoadEnd`);
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            无需网络连接，直接通过本地空源与多种异常/平台不兼容源验证容错边界。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 先点击「正常基线 (sample.png)」显示图片，再点击「空源 (null)」确认画面被清空。</Text>
          <Text style={styles.specText}>2. 点击「损坏 Base64 URI」，观察是否安全触发 onError 并输出错误信息。</Text>
          <Text style={styles.specText}>3. 点击「sf:star.fill 符号」，观察 HarmonyOS / Android 下的容错行为（不闪退）。</Text>
          <Text style={styles.specText}>4. 点击「非法协议 URI」（invalid://not-supported/a.png），验证协议错误回调。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• source={'{null}'} 清空内容，不触发异常或闪退。</Text>
          <Text style={styles.specText}>
            • 损坏 base64、非法协议均安全触发 onError 并返回可读错误描述。
          </Text>
          <Text style={styles.specText}>
            • sf: 符号为 iOS 专属能力（HarmonyOS 系统无 SF Symbols），鸿蒙端预期安全触发 onError 说明不支持，不静默通过、不崩溃。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${caseKey}-${reloadKey}`}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            onLoadEnd={handleLoadEnd}
            onLoadStart={handleLoadStart}
            source={current.source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label={EDGE_CASES.validSample.label}
            onPress={() => handleSelect('validSample')}
            tone={caseKey === 'validSample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={EDGE_CASES.nullSource.label}
            onPress={() => handleSelect('nullSource')}
            tone={caseKey === 'nullSource' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={EDGE_CASES.corruptedBase64.label}
            onPress={() => handleSelect('corruptedBase64')}
            tone={caseKey === 'corruptedBase64' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label={EDGE_CASES.sfSymbol.label}
            onPress={() => handleSelect('sfSymbol')}
            tone={caseKey === 'sfSymbol' ? 'danger' : 'secondary'}
          />
          <ActionButton
            label={EDGE_CASES.invalidProtocol.label}
            onPress={() => handleSelect('invalidProtocol')}
            tone={caseKey === 'invalidProtocol' ? 'danger' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前场景" value={current.label} />
        <DataRow label="场景说明" value={current.description} />
        <DataRow label="传入 source" value={current.sourceText} />
        <DataRow label="最近事件链路" value={lastEvent} />
        <DataRow label="累计 onError 次数" value={String(errorCount)} />
        <DataRow label="最近错误信息" value={lastError} />
        <CaseResult state={result} expected="核对无效源触发 onError，并人工确认空源清空预览。" manual />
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
