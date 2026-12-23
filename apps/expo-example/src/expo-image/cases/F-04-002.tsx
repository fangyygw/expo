import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageSource,
  type ImageTransition,
} from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type SourceKey = 'sample' | 'appIcon' | 'remoteA' | 'remoteB';
type TransitionTiming = NonNullable<ImageTransition['timing']>;
type TransitionEffect
  = | 'cross-dissolve'
    | 'flip-from-top'
    | 'flip-from-right'
    | 'flip-from-bottom'
    | 'flip-from-left'
    | 'curl-up'
    | 'curl-down'
    | null;

const DURATION_OPTIONS = [300, 800, 1500] as const;

const TIMING_OPTIONS: TransitionTiming[] = [
  'ease-in-out',
  'ease-in',
  'ease-out',
  'linear',
];

const EFFECT_OPTIONS: { label: string; value: TransitionEffect }[] = [
  { label: 'cross-dissolve', value: 'cross-dissolve' },
  { label: 'flip-from-top', value: 'flip-from-top' },
  { label: 'flip-from-right', value: 'flip-from-right' },
  { label: 'flip-from-bottom', value: 'flip-from-bottom' },
  { label: 'flip-from-left', value: 'flip-from-left' },
  { label: 'curl-up', value: 'curl-up' },
  { label: 'curl-down', value: 'curl-down' },
  { label: 'effect: null', value: null },
];

const SOURCE_ORDER: SourceKey[] = ['sample', 'appIcon', 'remoteA', 'remoteB'];

const SOURCE_MAP: Record<SourceKey, { label: string; source: number | ImageSource }> = {
  sample: { label: 'sample.png', source: samplePng },
  appIcon: { label: 'app-icon.png', source: appIconPng },
  remoteA: { label: '远程图 A', source: { uri: 'https://picsum.photos/id/15/500/320' } },
  remoteB: { label: '远程图 B', source: { uri: 'https://picsum.photos/id/42/500/320' } },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '过渡已应用' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '切换中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F04002() {
  const [disabled, setDisabled] = useState<boolean>(false);
  const [duration, setDuration] = useState<number>(800);
  const [timing, setTiming] = useState<TransitionTiming>('ease-in-out');
  const [effect, setEffect] = useState<TransitionEffect>('cross-dissolve');
  const [sourceKey, setSourceKey] = useState<SourceKey>('sample');
  const [switchCount, setSwitchCount] = useState<number>(0);
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const transitionProp: ImageTransition | null = disabled
    ? null
    : { duration, effect, timing };

  const currentSource = SOURCE_MAP[sourceKey];

  const androidEffectNote =
    Platform.OS === 'android' && !disabled && effect !== 'cross-dissolve'
      ? 'Android 上游 ImageTransition.kt 仅解析 duration 字段，其他 effect / timing 与 effect: null 均会按 cross-dissolve 淡入淡出执行。'
      : undefined;

  const reportConfig = (nextProp: ImageTransition | null, action: string) => {
    const note =
      Platform.OS === 'android' && nextProp && nextProp.effect !== 'cross-dissolve'
        ? 'Android 上游 ImageTransition.kt 仅解析 duration 字段，其他 effect / timing 与 effect: null 均会按 cross-dissolve 淡入淡出执行。'
        : undefined;
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action,
          source: currentSource.label,
          transition: nextProp,
          ...(note ? { note } : {}),
        },
        null,
        2
      ),
    });
  };

  const handleToggleDisabled = (nextDisabled: boolean) => {
    setDisabled(nextDisabled);
    const nextProp: ImageTransition | null = nextDisabled
      ? null
      : { duration, effect, timing };
    reportConfig(nextProp, nextDisabled ? 'disableTransition(null)' : 'enableTransitionObject');
  };

  const handleSelectDuration = (nextDuration: number) => {
    setDisabled(false);
    setDuration(nextDuration);
    reportConfig({ duration: nextDuration, effect, timing }, 'setDuration');
  };

  const handleSelectTiming = (nextTiming: TransitionTiming) => {
    setDisabled(false);
    setTiming(nextTiming);
    reportConfig({ duration, effect, timing: nextTiming }, 'setTiming');
  };

  const handleSelectEffect = (nextEffect: TransitionEffect) => {
    setDisabled(false);
    setEffect(nextEffect);
    reportConfig({ duration, effect: nextEffect, timing }, 'setEffect');
  };

  const handleSwitchSource = (nextKey: SourceKey) => {
    // An unchanged source does not trigger a new native load.
    if (nextKey === sourceKey) return;
    setSourceKey(nextKey);
    setSwitchCount(n => n + 1);
    setResult({
      phase: 'running',
      output: `切换图片至 ${SOURCE_MAP[nextKey].label}，transition=${JSON.stringify(transitionProp)}`,
    });
  };

  const handleNextSource = () => {
    const idx = SOURCE_ORDER.indexOf(sourceKey);
    const nextKey = SOURCE_ORDER[(idx + 1) % SOURCE_ORDER.length] ?? 'sample';
    handleSwitchSource(nextKey);
  };

  const handleLoad = (event: ImageLoadEventData) => {
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          height: event.source.height,
          source: currentSource.label,
          switchCount,
          transition: transitionProp,
          width: event.source.width,
          ...(androidEffectNote ? { note: androidEffectNote } : {}),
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
          error: event.error,
          event: 'onError',
          source: currentSource.label,
          transition: transitionProp,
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
            同一 Image 组件保持挂载，通过配置 ImageTransition 对象（duration / timing / effect）或置 null 后切换图片源观察过渡动画。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 调整 duration（300 / 800 / 1500）、timing（ease-in-out / ease-in / ease-out / linear）
            与 effect（cross-dissolve、flip-*、curl-*、null）。
          </Text>
          <Text style={styles.specText}>
            2. 每次修改参数后点击「切换下一张 →」观察对应过渡效果与缓动曲线。
          </Text>
          <Text style={styles.specText}>
            3. 点击「transition: null (关闭)」后再次切换图片，验证过渡动画完全关闭。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • HarmonyOS 与 iOS：支持 cross-dissolve、flip-from-*、curl-up、curl-down、timing 曲线，以及 transition / effect 置 null 关闭过渡。
          </Text>
          <Text style={styles.specText}>
            • Android：上游 expo-image 规范（Image.types.ts &amp; ImageTransition.kt）仅支持 cross-dissolve 且仅读取 duration，其他 effect / timing 均按淡入淡出降级执行，无崩溃。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            contentFit="cover"
            onError={handleError}
            onLoad={handleLoad}
            source={currentSource.source}
            style={styles.previewImage}
            transition={transitionProp}
          />
          <Text style={styles.caption}>
            当前 transition：{transitionProp === null ? 'null（已关闭）' : JSON.stringify(transitionProp)}
          </Text>
          {Platform.OS === 'android' && (
            <Text style={styles.caption}>
              平台说明：Android 上游仅支持 cross-dissolve（仅读取 duration），切换其他 effect 仍表现为淡入淡出。
            </Text>
          )}
        </View>

        <Text style={styles.sectionLabel}>触发图片切换（同实例）</Text>
        <ActionRow>
          <ActionButton label="切换下一张 →" onPress={handleNextSource} tone="primary" />
          {SOURCE_ORDER.map(key => (
            <ActionButton
              key={key}
              label={SOURCE_MAP[key].label}
              onPress={() => handleSwitchSource(key)}
              tone={sourceKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>总开关（对象配置 / null）</Text>
        <ActionRow>
          <ActionButton
            label="启用对象配置"
            onPress={() => handleToggleDisabled(false)}
            tone={!disabled ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="transition: null (关闭)"
            onPress={() => handleToggleDisabled(true)}
            tone={disabled ? 'danger' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>duration（毫秒）</Text>
        <ActionRow>
          {DURATION_OPTIONS.map(ms => (
            <ActionButton
              key={ms}
              label={`${ms} ms`}
              onPress={() => handleSelectDuration(ms)}
              tone={!disabled && duration === ms ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>timing（时间曲线）</Text>
        <ActionRow>
          {TIMING_OPTIONS.map(item => (
            <ActionButton
              key={item}
              label={item}
              onPress={() => handleSelectTiming(item)}
              tone={!disabled && timing === item ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>effect（过渡效果）</Text>
        <ActionRow>
          {EFFECT_OPTIONS.map(item => (
            <ActionButton
              key={item.value ?? 'null'}
              label={item.label}
              onPress={() => handleSelectEffect(item.value)}
              tone={!disabled && effect === item.value ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow
          label="transition"
          value={transitionProp === null ? 'null' : JSON.stringify(transitionProp)}
        />
        <DataRow
          label="平台支持说明"
          value={
            Platform.OS === 'android'
              ? '仅支持 cross-dissolve（上游仅读取 duration）'
              : '支持 cross-dissolve / flip-* / curl-* / timing / null'
          }
        />
        <DataRow label="当前图片源" value={currentSource.label} />
        <DataRow label="已切换次数" value={switchCount} />
        <CaseResult state={result} expected="人工确认动画效果、缓动、关闭过渡及平台降级行为。" manual />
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
    overflow: 'hidden',
    padding: 12,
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
