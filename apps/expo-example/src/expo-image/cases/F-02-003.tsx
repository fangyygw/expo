import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps,
  type ImageSource,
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

type CompatScenarioKey = 'defaultOnly' | 'loadingIndicatorOnly' | 'defaultVsLoading' | 'placeholderPriority';

type MainSourceMode = 'nullSource' | 'uncachedRemote';

const BLURHASH_SOURCE: ImageSource = {
  blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
};

const INLINE_CHECKER_URI
  = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAATElEQVR4nO3OsQ0AIAwDwUzAFkzGbAyHGCJskBTIcvOFy5cv5rpZbexT7rcPAAAA2AHqg64HAACAH6A+6HoAAAD4AeqDrgcAAIAd8ABIsBqXb5YB7gAAAABJRU5ErkJggg==';

const LOADING_INDICATOR_SOURCE: ImageSource = {
  uri: INLINE_CHECKER_URI,
};

const SCENARIOS: Record<
  CompatScenarioKey,
  {
    defaultSource: ImageSource | null;
    expectedDisplay: string;
    label: string;
    loadingIndicatorSource: ImageSource | null;
    placeholder: ImageProps['placeholder'];
  }
> = {
  defaultOnly: {
    defaultSource: BLURHASH_SOURCE,
    expectedDisplay: '展示 defaultSource（BlurHash 模糊图）',
    label: '仅 defaultSource',
    loadingIndicatorSource: null,
    placeholder: null,
  },
  loadingIndicatorOnly: {
    defaultSource: null,
    expectedDisplay: '展示 loadingIndicatorSource（蓝青棋盘格 Data URI）',
    label: '仅 loadingIndicatorSource',
    loadingIndicatorSource: LOADING_INDICATOR_SOURCE,
    placeholder: null,
  },
  defaultVsLoading: {
    defaultSource: BLURHASH_SOURCE,
    expectedDisplay: 'defaultSource 优先于 loadingIndicatorSource（展示 BlurHash）',
    label: 'default + loadingIndicator',
    loadingIndicatorSource: LOADING_INDICATOR_SOURCE,
    placeholder: null,
  },
  placeholderPriority: {
    defaultSource: BLURHASH_SOURCE,
    expectedDisplay: 'placeholder 优先级最高（展示 sample.png，覆盖废弃属性）',
    label: 'placeholder + 废弃属性共存',
    loadingIndicatorSource: LOADING_INDICATOR_SOURCE,
    placeholder: samplePng,
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '场景已生效' };
  if (phase === 'error') return { tone: 'danger', text: '主图加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '占位展示中，等待主图' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F02003() {
  const [scenarioKey, setScenarioKey] = useState<CompatScenarioKey>('defaultOnly');
  const [mainMode, setMainMode] = useState<MainSourceMode>('nullSource');
  const [nonce, setNonce] = useState(1);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'success',
    output: JSON.stringify(
      {
        scenario: 'defaultOnly',
        expectedDisplay: SCENARIOS.defaultOnly.expectedDisplay,
        mainSource: null,
      },
      null,
      2
    ),
  });

  const current = SCENARIOS[scenarioKey];
  const remoteUrl = `https://picsum.photos/id/1015/500/350?nocache=${nonce}`;
  const mainSource: ImageProps['source'] = mainMode === 'nullSource' ? null : { uri: remoteUrl };

  const handleUpdate = (nextScenario: CompatScenarioKey, nextMain: MainSourceMode) => {
    const nextNonce = nonce + 1;
    setScenarioKey(nextScenario);
    setMainMode(nextMain);
    setNonce(nextNonce);
    setLoadInfo({});

    if (nextMain === 'nullSource') {
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            scenario: nextScenario,
            expectedDisplay: SCENARIOS[nextScenario].expectedDisplay,
            mainSource: null,
          },
          null,
          2
        ),
      });
      return;
    }

    setResult({
      phase: 'running',
      output: `场景「${SCENARIOS[nextScenario].label}」兜底占位生效，正在加载未缓存远程主图...`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          scenario: scenarioKey,
          expectedFallback: current.expectedDisplay,
          note: '远程主图加载完成，替换了占位图。',
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    if (Platform.OS === 'android' && mainMode === 'nullSource') {
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            event: 'onError (expected for source={null} on Android)',
            scenario: scenarioKey,
            expectedDisplay: current.expectedDisplay,
            mainSource: null,
            note: 'Android Glide 对 source={null} 回调空模型提示，兼容兜底占位图保持正常显示。',
          },
          null,
          2
        ),
      });
      return;
    }
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          scenario: scenarioKey,
          error: event.error,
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
            内置 BlurHash 对象（defaultSource）、内联蓝青棋盘格 Data URI（loadingIndicatorSource）与本地 sample.png（placeholder）。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 在 source={'{null}'} 下分别切换「仅 defaultSource」与「仅 loadingIndicatorSource」，确认两项 RN 兼容属性均可兜底占位。
          </Text>
          <Text style={styles.specText}>
            2. 点击「default + loadingIndicator」，验证 defaultSource 优先于 loadingIndicatorSource（显示 BlurHash）。
          </Text>
          <Text style={styles.specText}>
            3. 点击「placeholder + 废弃属性共存」，验证 placeholder（sample.png）优先级最高。
          </Text>
          <Text style={styles.specText}>
            4. 切换主图为「未缓存远程图」，观察加载中先显示对应兜底图，加载完成后被远程图替换。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 优先级严格遵循 placeholder &gt; defaultSource &gt; loadingIndicatorSource。</Text>
          <Text style={styles.specText}>• 各场景画面与预期一致，无运行时报错或崩溃。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${scenarioKey}-${mainMode}-${nonce}`}
            cachePolicy="none"
            contentFit="cover"
            defaultSource={current.defaultSource}
            loadingIndicatorSource={current.loadingIndicatorSource}
            onError={handleError}
            onLoad={handleLoad}
            placeholder={current.placeholder}
            placeholderContentFit="contain"
            source={mainSource}
            style={styles.previewImage}
            transition={350}
          />
        </View>

        <Text style={styles.sectionLabel}>1. 选择 RN 兼容占位组合</Text>
        <ActionRow>
          <ActionButton
            label={SCENARIOS.defaultOnly.label}
            onPress={() => handleUpdate('defaultOnly', mainMode)}
            tone={scenarioKey === 'defaultOnly' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={SCENARIOS.loadingIndicatorOnly.label}
            onPress={() => handleUpdate('loadingIndicatorOnly', mainMode)}
            tone={scenarioKey === 'loadingIndicatorOnly' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={SCENARIOS.defaultVsLoading.label}
            onPress={() => handleUpdate('defaultVsLoading', mainMode)}
            tone={scenarioKey === 'defaultVsLoading' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={SCENARIOS.placeholderPriority.label}
            onPress={() => handleUpdate('placeholderPriority', mainMode)}
            tone={scenarioKey === 'placeholderPriority' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>2. 选择主图 source</Text>
        <ActionRow>
          <ActionButton
            label="source={null}（持久观察兜底）"
            onPress={() => handleUpdate(scenarioKey, 'nullSource')}
            tone={mainMode === 'nullSource' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="未缓存远程图（观察替换）"
            onPress={() => handleUpdate(scenarioKey, 'uncachedRemote')}
            tone={mainMode === 'uncachedRemote' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前场景" value={current.label} />
        <DataRow label="预期展示" value={current.expectedDisplay} />
        <DataRow label="placeholder" value={current.placeholder ? 'sample.png' : 'null'} />
        <DataRow label="defaultSource" value={current.defaultSource ? '{ blurhash }' : 'null'} />
        <DataRow
          label="loadingIndicatorSource"
          value={current.loadingIndicatorSource ? '{ uri: data:image/png;... }' : 'null'}
        />
        <DataRow
          label="主图尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工确认 placeholder、defaultSource 与 loadingIndicatorSource 的优先级。" manual />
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
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
  previewBox: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 8,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
