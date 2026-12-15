import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps,
  type SFSymbolEffect,
} from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import { ActionButton, ActionRow, type AsyncResultState, DataRow, Panel, Tag } from '@/src/ui';

type LoadingMode = NonNullable<ImageProps['loading']>;
type ResponsivePolicyMode = NonNullable<ImageProps['responsivePolicy']>;
type SfEffectKey = 'null' | 'bounce' | 'pulseRepeat';

const LOADING_MODES: LoadingMode[] = ['lazy', 'eager'];
const RESPONSIVE_POLICIES: ResponsivePolicyMode[] = ['static', 'initial', 'live'];

const SF_EFFECT_MAP: Record<SfEffectKey, { label: string; value: SFSymbolEffect | null }> = {
  null: { label: 'null', value: null },
  bounce: { label: '"bounce"', value: 'bounce' },
  pulseRepeat: {
    label: '{ effect: "pulse", repeat: -1 }',
    value: { effect: 'pulse', repeat: -1 },
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '兼容稳定（零崩溃）' };
  if (phase === 'error') return { tone: 'danger', text: '出现错误' };
  if (phase === 'running') return { tone: 'signal', text: '加载验证中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F11002() {
  const [loading, setLoading] = useState<LoadingMode>('lazy');
  const [responsivePolicy, setResponsivePolicy] = useState<ResponsivePolicyMode>('static');
  const [draggable, setDraggable] = useState(false);
  const [enableLiveTextInteraction, setEnableLiveTextInteraction] = useState(false);
  const [enforceEarlyResizing, setEnforceEarlyResizing] = useState(false);
  const [preferHighDynamicRange, setPreferHighDynamicRange] = useState(false);
  const [useAppleWebpCodec, setUseAppleWebpCodec] = useState(true);
  const [sfEffectKey, setSfEffectKey] = useState<SfEffectKey>('null');
  const [useAppIcon, setUseAppIcon] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadCount, setLoadCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [lastSize, setLastSize] = useState('-');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const sfEffectMeta = SF_EFFECT_MAP[sfEffectKey];

  const snapshotProps = (
    overrides?: Partial<{
      loading: LoadingMode;
      responsivePolicy: ResponsivePolicyMode;
      draggable: boolean;
      enableLiveTextInteraction: boolean;
      enforceEarlyResizing: boolean;
      preferHighDynamicRange: boolean;
      useAppleWebpCodec: boolean;
      sfEffectKey: SfEffectKey;
    }>
  ) => {
    const nextSfKey = overrides?.sfEffectKey ?? sfEffectKey;
    return {
      loading: overrides?.loading ?? loading,
      responsivePolicy: overrides?.responsivePolicy ?? responsivePolicy,
      draggable: overrides?.draggable ?? draggable,
      enableLiveTextInteraction: overrides?.enableLiveTextInteraction ?? enableLiveTextInteraction,
      enforceEarlyResizing: overrides?.enforceEarlyResizing ?? enforceEarlyResizing,
      preferHighDynamicRange: overrides?.preferHighDynamicRange ?? preferHighDynamicRange,
      useAppleWebpCodec: overrides?.useAppleWebpCodec ?? useAppleWebpCodec,
      sfEffect: SF_EFFECT_MAP[nextSfKey].value,
    };
  };

  const triggerVerify = (action: string, overrides?: Parameters<typeof snapshotProps>[0]) => {
    setReloadKey((n) => n + 1);
    setResult({
      phase: 'running',
      output: JSON.stringify(
        {
          action,
          props: snapshotProps(overrides),
        },
        null,
        2
      ),
    });
  };

  const handleCycleLoading = () => {
    const next =
      LOADING_MODES[(LOADING_MODES.indexOf(loading) + 1) % LOADING_MODES.length] ?? 'lazy';
    setLoading(next);
    triggerVerify(`loading -> ${next}`, { loading: next });
  };

  const handleCycleResponsive = () => {
    const nextIdx =
      (RESPONSIVE_POLICIES.indexOf(responsivePolicy) + 1) % RESPONSIVE_POLICIES.length;
    const next = RESPONSIVE_POLICIES[nextIdx] ?? 'static';
    setResponsivePolicy(next);
    triggerVerify(`responsivePolicy -> ${next}`, { responsivePolicy: next });
  };

  const handleCycleSfEffect = () => {
    const order: SfEffectKey[] = ['null', 'bounce', 'pulseRepeat'];
    const next = order[(order.indexOf(sfEffectKey) + 1) % order.length] ?? 'null';
    setSfEffectKey(next);
    triggerVerify(`sfEffect -> ${SF_EFFECT_MAP[next].label}`, { sfEffectKey: next });
  };

  const handleEnableAllCombo = () => {
    setLoading('eager');
    setResponsivePolicy('live');
    setDraggable(true);
    setEnableLiveTextInteraction(true);
    setEnforceEarlyResizing(true);
    setPreferHighDynamicRange(true);
    setUseAppleWebpCodec(false);
    setSfEffectKey('pulseRepeat');
    triggerVerify('切换至全开启跨平台属性组合', {
      loading: 'eager',
      responsivePolicy: 'live',
      draggable: true,
      enableLiveTextInteraction: true,
      enforceEarlyResizing: true,
      preferHighDynamicRange: true,
      useAppleWebpCodec: false,
      sfEffectKey: 'pulseRepeat',
    });
  };

  const handleResetDefaults = () => {
    setLoading('lazy');
    setResponsivePolicy('static');
    setDraggable(false);
    setEnableLiveTextInteraction(false);
    setEnforceEarlyResizing(false);
    setPreferHighDynamicRange(false);
    setUseAppleWebpCodec(true);
    setSfEffectKey('null');
    triggerVerify('重置为默认跨平台属性组合', {
      loading: 'lazy',
      responsivePolicy: 'static',
      draggable: false,
      enableLiveTextInteraction: false,
      enforceEarlyResizing: false,
      preferHighDynamicRange: false,
      useAppleWebpCodec: true,
      sfEffectKey: 'null',
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const sizeText = `${event.source.width} × ${event.source.height}`;
    setLastSize(sizeText);
    setLoadCount((n) => n + 1);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          size: sizeText,
          cacheType: event.cacheType,
          props: snapshotProps(),
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    setErrorCount((n) => n + 1);
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          error: event.error,
          props: snapshotProps(),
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
            使用内置本地图片 sample.png / app-icon.png，无需网络，验证鸿蒙端对 Web 与 iOS
            专属属性的静默兼容能力。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 逐项切换 Web 属性（loading、responsivePolicy、draggable）与 iOS 属性
            （enableLiveTextInteraction、enforceEarlyResizing、preferHighDynamicRange、useAppleWebpCodec、sfEffect）。
          </Text>
          <Text style={styles.specText}>
            2. 点击「全开启组合」与「重置默认组合」以及「切换图片源」，观察每次重新挂载与更新后
            onLoad 是否稳定触发。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 所有 Web / iOS 专属属性任意组合传入均零崩溃、无原生桥接异常。
          </Text>
          <Text style={styles.specText}>
            • 预览图稳定显示，底部成功计数持续递增，错误计数保持为 0。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${useAppIcon ? 'icon' : 'sample'}-${reloadKey}`}
            contentFit="contain"
            draggable={draggable}
            enableLiveTextInteraction={enableLiveTextInteraction}
            enforceEarlyResizing={enforceEarlyResizing}
            loading={loading}
            onError={handleError}
            onLoad={handleLoad}
            preferHighDynamicRange={preferHighDynamicRange}
            responsivePolicy={responsivePolicy}
            sfEffect={sfEffectMeta.value}
            source={useAppIcon ? appIconPng : samplePng}
            style={styles.previewImage}
            useAppleWebpCodec={useAppleWebpCodec}
          />
        </View>

        <ActionRow>
          <ActionButton
            label={`loading: ${loading}`}
            onPress={handleCycleLoading}
            tone="secondary"
          />
          <ActionButton
            label={`responsive: ${responsivePolicy}`}
            onPress={handleCycleResponsive}
            tone="secondary"
          />
          <ActionButton
            label={`draggable: ${String(draggable)}`}
            onPress={() => {
              const next = !draggable;
              setDraggable(next);
              triggerVerify(`draggable -> ${String(next)}`, { draggable: next });
            }}
            tone={draggable ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label={`liveText: ${String(enableLiveTextInteraction)}`}
            onPress={() => {
              const next = !enableLiveTextInteraction;
              setEnableLiveTextInteraction(next);
              triggerVerify(`enableLiveTextInteraction -> ${String(next)}`, {
                enableLiveTextInteraction: next,
              });
            }}
            tone={enableLiveTextInteraction ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={`earlyResizing: ${String(enforceEarlyResizing)}`}
            onPress={() => {
              const next = !enforceEarlyResizing;
              setEnforceEarlyResizing(next);
              triggerVerify(`enforceEarlyResizing -> ${String(next)}`, {
                enforceEarlyResizing: next,
              });
            }}
            tone={enforceEarlyResizing ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={`HDR: ${String(preferHighDynamicRange)}`}
            onPress={() => {
              const next = !preferHighDynamicRange;
              setPreferHighDynamicRange(next);
              triggerVerify(`preferHighDynamicRange -> ${String(next)}`, {
                preferHighDynamicRange: next,
              });
            }}
            tone={preferHighDynamicRange ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label={`appleWebp: ${String(useAppleWebpCodec)}`}
            onPress={() => {
              const next = !useAppleWebpCodec;
              setUseAppleWebpCodec(next);
              triggerVerify(`useAppleWebpCodec -> ${String(next)}`, {
                useAppleWebpCodec: next,
              });
            }}
            tone={useAppleWebpCodec ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={`sfEffect: ${sfEffectMeta.label}`}
            onPress={handleCycleSfEffect}
            tone={sfEffectKey !== 'null' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton label="全开启组合" onPress={handleEnableAllCombo} tone="primary" />
          <ActionButton label="重置默认组合" onPress={handleResetDefaults} tone="secondary" />
          <ActionButton
            label={useAppIcon ? '切回 sample.png' : '切换 app-icon.png'}
            onPress={() => {
              setUseAppIcon((v) => !v);
              triggerVerify('切换预览图片源');
            }}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow
          label="Web 属性"
          value={`loading=${loading}, responsive=${responsivePolicy}, draggable=${String(draggable)}`}
        />
        <DataRow
          label="iOS 布尔属性"
          value={`liveText=${String(enableLiveTextInteraction)}, earlyResize=${String(enforceEarlyResizing)}, hdr=${String(preferHighDynamicRange)}, appleWebp=${String(useAppleWebpCodec)}`}
        />
        <DataRow label="sfEffect" value={sfEffectMeta.label} />
        <DataRow label="最近图片尺寸" value={lastSize} />
        <DataRow label="成功 / 错误计数" value={`${loadCount} 成功 / ${errorCount} 错误`} />
        <CaseResult
          state={result}
          expected="核对成功与错误计数，并人工确认属性组合下图片稳定显示。"
          manual
        />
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
    height: '100%',
    width: '100%',
  },
});
