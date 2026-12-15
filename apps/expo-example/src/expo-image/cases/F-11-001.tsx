import { CaseResult } from '@/src/registry';
import { Image, type ImageErrorEventData, type ImageLoadEventData } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Field,
  Panel,
  Tag,
} from '@/src/ui';

type LabelPreset = 'onlyLabel' | 'onlyAlt' | 'bothPriority' | 'empty';

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '配置已生效' };
  if (phase === 'error') return { tone: 'danger', text: '加载异常' };
  if (phase === 'running') return { tone: 'signal', text: '更新中' };
  return { tone: 'neutral', text: '待操作' };
}

export default function F11001() {
  const [accessible, setAccessible] = useState(true);
  const [focusable, setFocusable] = useState(true);
  const [labelInput, setLabelInput] = useState('主朗读标签（accessibilityLabel 优先）');
  const [altInput, setAltInput] = useState('替代描述文本（alt 次级）');
  const [activePreset, setActivePreset] = useState<LabelPreset>('bothPriority');
  const [imageState, setImageState] = useState('加载中');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'success',
    output: JSON.stringify(
      {
        accessible: true,
        focusable: true,
        accessibilityLabel: '主朗读标签（accessibilityLabel 优先）',
        alt: '替代描述文本（alt 次级）',
        effectiveLabel: '主朗读标签（accessibilityLabel 优先）',
        priorityRule: 'accessibilityLabel ?? alt（同时设置时 accessibilityLabel 优先生效）',
      },
      null,
      2
    ),
  });

  const resolvedLabel = labelInput.trim() ? labelInput.trim() : undefined;
  const resolvedAlt = altInput.trim() ? altInput.trim() : undefined;
  const effectiveLabel = resolvedLabel ?? resolvedAlt;

  const commitSnapshot = (
    nextAccessible: boolean,
    nextFocusable: boolean,
    nextLabel: string,
    nextAlt: string,
    action: string
  ) => {
    const cleanLabel = nextLabel.trim() ? nextLabel.trim() : undefined;
    const cleanAlt = nextAlt.trim() ? nextAlt.trim() : undefined;
    const resolved = cleanLabel ?? cleanAlt;
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action,
          accessible: nextAccessible,
          focusable: nextFocusable,
          accessibilityLabel: cleanLabel ?? null,
          alt: cleanAlt ?? null,
          effectiveLabel: resolved ?? null,
          priorityRule: 'accessibilityLabel ?? alt（同时设置时 accessibilityLabel 优先生效）',
        },
        null,
        2
      ),
    });
  };

  const handleToggleAccessible = (next: boolean) => {
    setAccessible(next);
    commitSnapshot(next, focusable, labelInput, altInput, `accessible -> ${String(next)}`);
  };

  const handleToggleFocusable = (next: boolean) => {
    setFocusable(next);
    commitSnapshot(accessible, next, labelInput, altInput, `focusable -> ${String(next)}`);
  };

  const handleApplyPreset = (preset: LabelPreset) => {
    setActivePreset(preset);
    let nextLabel = '';
    let nextAlt = '';
    if (preset === 'onlyLabel') {
      nextLabel = '仅设置 accessibilityLabel 朗读文本';
      nextAlt = '';
    } else if (preset === 'onlyAlt') {
      nextLabel = '';
      nextAlt = '仅设置 alt 替代描述文本';
    } else if (preset === 'bothPriority') {
      nextLabel = '主朗读标签（accessibilityLabel 优先）';
      nextAlt = '替代描述文本（alt 次级）';
    }
    setLabelInput(nextLabel);
    setAltInput(nextAlt);
    commitSnapshot(accessible, focusable, nextLabel, nextAlt, `preset -> ${preset}`);
  };

  const handleChangeLabel = (text: string) => {
    setLabelInput(text);
    commitSnapshot(accessible, focusable, text, altInput, '更新 accessibilityLabel');
  };

  const handleChangeAlt = (text: string) => {
    setAltInput(text);
    commitSnapshot(accessible, focusable, labelInput, text, '更新 alt');
  };

  const handleLoad = (event: ImageLoadEventData) => {
    setImageState(`已加载 (${event.source.width} × ${event.source.height})`);
  };

  const handleError = (event: ImageErrorEventData) => {
    setImageState(`加载失败: ${event.error}`);
    setResult({
      phase: 'error',
      output: JSON.stringify({ event: 'onError', error: event.error }, null, 2),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置本地 sample.png，可配合系统屏幕朗读（TalkBack /
            屏幕朗读）或外接键盘焦点导航进行验证。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 切换 accessible（true / false）与 focusable（true / false），确认组件更新正常无报错。
          </Text>
          <Text style={styles.specText}>
            2. 依次点击「仅 accessibilityLabel」「仅
            alt」「同时设置（验证优先级）」「全部清空」预设按钮。
          </Text>
          <Text style={styles.specText}>
            3. 在输入框自定义文本，观察底部 Result 中当前生效的无障碍属性配置与最终朗读文本。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • accessible、focusable、accessibilityLabel、alt 均可动态切换，无崩溃。
          </Text>
          <Text style={styles.specText}>
            • 优先级规则：ExpoImage 透传 accessibilityLabel ?? alt，同时设置时 accessibilityLabel
            优先； 仅设置 alt 时自动兜底。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            accessibilityLabel={resolvedLabel}
            accessible={accessible}
            alt={resolvedAlt}
            contentFit="contain"
            focusable={focusable}
            onError={handleError}
            onLoad={handleLoad}
            source={samplePng}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label={`accessible: ${String(accessible)}`}
            onPress={() => handleToggleAccessible(!accessible)}
            tone={accessible ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={`focusable: ${String(focusable)}`}
            onPress={() => handleToggleFocusable(!focusable)}
            tone={focusable ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="仅 accessibilityLabel"
            onPress={() => handleApplyPreset('onlyLabel')}
            tone={activePreset === 'onlyLabel' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="仅 alt"
            onPress={() => handleApplyPreset('onlyAlt')}
            tone={activePreset === 'onlyAlt' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="同时设置（验证优先级）"
            onPress={() => handleApplyPreset('bothPriority')}
            tone={activePreset === 'bothPriority' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="全部清空"
            onPress={() => handleApplyPreset('empty')}
            tone={activePreset === 'empty' ? 'danger' : 'secondary'}
          />
        </ActionRow>

        <Field
          label="accessibilityLabel（留空则传 undefined）"
          onChangeText={handleChangeLabel}
          placeholder="输入 accessibilityLabel"
          value={labelInput}
        />

        <Field
          label="alt（留空则传 undefined，作为 accessibilityLabel 别名兜底）"
          onChangeText={handleChangeAlt}
          placeholder="输入 alt 描述"
          value={altInput}
        />
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="accessible" value={String(accessible)} />
        <DataRow label="focusable" value={String(focusable)} />
        <DataRow label="accessibilityLabel" value={resolvedLabel ?? 'undefined'} />
        <DataRow label="alt" value={resolvedAlt ?? 'undefined'} />
        <DataRow label="生效朗读文本" value={effectiveLabel ?? 'undefined（无文本）'} />
        <DataRow label="图片加载状态" value={imageState} />
        <CaseResult
          state={result}
          expected="用无障碍焦点和朗读确认 accessibilityLabel 优先、alt 兜底及焦点设置。"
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
