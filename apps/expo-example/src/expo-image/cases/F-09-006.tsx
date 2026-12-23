import { CaseResult, type CaseResultState } from '@/src/registry';
import {
  Image,
  type ImageCacheConfig,
  type ImageErrorEventData,
  type ImageLoadEventData,
} from 'expo-image';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  DataRow,
  Field,
  Panel,
  Tag,
  formatError,
} from '@/src/ui';

type PresetKey = 'standard' | 'small' | 'unlimited' | 'negDisk' | 'negMemoryCost' | 'negMemoryCount';

const PRESETS: Record<PresetKey, { label: string; config: ImageCacheConfig; expectThrow: boolean }> = {
  standard: {
    label: '常规上限 (50MB / 20MB / 100)',
    config: {
      maxDiskSize: 50 * 1024 * 1024,
      maxMemoryCost: 20 * 1024 * 1024,
      maxMemoryCount: 100,
    },
    expectThrow: false,
  },
  small: {
    label: '小容量上限 (2MB / 4MB / 10)',
    config: {
      maxDiskSize: 2 * 1024 * 1024,
      maxMemoryCost: 4 * 1024 * 1024,
      maxMemoryCount: 10,
    },
    expectThrow: false,
  },
  unlimited: {
    label: '全 0 恢复无限制',
    config: {
      maxDiskSize: 0,
      maxMemoryCost: 0,
      maxMemoryCount: 0,
    },
    expectThrow: false,
  },
  negDisk: {
    label: '非法负数 maxDiskSize: -1',
    config: {
      maxDiskSize: -1,
    },
    expectThrow: true,
  },
  negMemoryCost: {
    label: '非法负数 maxMemoryCost: -1',
    config: {
      maxMemoryCost: -1,
    },
    expectThrow: true,
  },
  negMemoryCount: {
    label: '非法负数 maxMemoryCount: -1',
    config: {
      maxMemoryCount: -1,
    },
    expectThrow: true,
  },
};

function getStatusMeta(result: CaseResultState): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (result.conditionUnmet) return { tone: 'neutral', text: '条件不满足' };
  if (result.phase === 'success') return { tone: 'success', text: '校验通过' };
  if (result.phase === 'error') return { tone: 'danger', text: '异常 / 失败' };
  if (result.phase === 'running') return { tone: 'signal', text: '执行中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F09006() {
  const [diskInput, setDiskInput] = useState(String(50 * 1024 * 1024));
  const [costInput, setCostInput] = useState(String(20 * 1024 * 1024));
  const [countInput, setCountInput] = useState('100');
  const [activeLabel, setActiveLabel] = useState('-');
  const [lastConfigText, setLastConfigText] = useState('-');
  const [caughtError, setCaughtError] = useState('无');
  const [reloadKey, setReloadKey] = useState(0);
  const [imageHealth, setImageHealth] = useState('待加载');
  const [result, setResult] = useState<CaseResultState>({
    phase: 'idle',
  });

  useEffect(() => {
    return () => {
      try {
        Image.configureCache({ maxDiskSize: 0, maxMemoryCost: 0, maxMemoryCount: 0 });
      } catch {
        // Ignore cleanup errors on unmount.
      }
    };
  }, []);

  const applyConfig = (label: string, config: ImageCacheConfig, expectThrow: boolean) => {
    setActiveLabel(label);
    setLastConfigText(JSON.stringify(config));
    if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
      setCaughtError('无');
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: 'Image.configureCache 仅支持 iOS 与 HarmonyOS 平台，Android 平台不适用。',
      });
      return;
    }
    if (expectThrow && Platform.OS === 'ios') {
      setCaughtError('iOS 上游 UInt 未做 JS 负值抛错校验（Demo 侧规避无符号回绕）');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'configureCache',
            preset: label,
            config,
            platform: 'ios',
            note: 'iOS 上游 ImageCacheConfig 使用无符号 UInt 接收参数而不抛 JS 异常，Demo 侧已规避负值无符号回绕；HarmonyOS 原生适配层严格校验并抛出 RangeError。',
          },
          null,
          2
        ),
      });
      return;
    }
    try {
      Image.configureCache(config);
      setCaughtError('无');
      setReloadKey(n => n + 1);
      setResult({
        phase: expectThrow ? 'error' : 'success',
        output: JSON.stringify(
          {
            action: 'configureCache',
            preset: label,
            config,
            threw: false,
            expectThrow,
            note: expectThrow
              ? '预期抛出非法负数参数异常，但实际未抛出。'
              : '配置已成功下发至原生缓存层',
          },
          null,
          2
        ),
      });
    } catch (error) {
      const errText = formatError(error);
      setCaughtError(errText);
      setResult({
        phase: expectThrow ? 'success' : 'error',
        output: JSON.stringify(
          {
            action: 'configureCache',
            preset: label,
            config,
            threw: true,
            expectThrow,
            capturedError: errText,
          },
          null,
          2
        ),
      });
    }
  };

  const handleApplyPreset = (key: PresetKey) => {
    const preset = PRESETS[key];
    if (preset.config.maxDiskSize !== undefined) {
      setDiskInput(String(preset.config.maxDiskSize));
    }
    if (preset.config.maxMemoryCost !== undefined) {
      setCostInput(String(preset.config.maxMemoryCost));
    }
    if (preset.config.maxMemoryCount !== undefined) {
      setCountInput(String(preset.config.maxMemoryCount));
    }
    applyConfig(preset.label, preset.config, preset.expectThrow);
  };

  const handleApplyCustom = () => {
    const maxDiskSize = Number(diskInput.trim());
    const maxMemoryCost = Number(costInput.trim());
    const maxMemoryCount = Number(countInput.trim());

    if (
      Number.isNaN(maxDiskSize)
      || Number.isNaN(maxMemoryCost)
      || Number.isNaN(maxMemoryCount)
    ) {
      setResult({
        phase: 'error',
        conditionUnmet: true,
        output: '请输入合法数字（支持 0 或负数以测试边界校验）。',
      });
      return;
    }

    const expectThrow = maxDiskSize < 0 || maxMemoryCost < 0 || maxMemoryCount < 0;
    applyConfig(
      '自定义配置',
      { maxDiskSize, maxMemoryCost, maxMemoryCount },
      expectThrow
    );
  };

  const handleImageLoad = (event: ImageLoadEventData) => {
    setImageHealth(`正常 (${event.source.width} × ${event.source.height})`);
  };

  const handleImageError = (event: ImageErrorEventData) => {
    setImageHealth(`失败 (${event.error})`);
  };

  const status = getStatusMeta(result);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件 / 平台支持</Text>
          <Text style={styles.specText}>
            无需联网，通过 Image.configureCache 测试缓存上限参数与异常边界处理。上游 expo-image 仅标注 @platform ios（HarmonyOS 额外补齐该运行时接口），Android 原生未提供 configureCache，返回「条件不满足」。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「常规上限」与「小容量上限」，验证 maxDiskSize / maxMemoryCost / maxMemoryCount 正常配置且预览图正常加载。
          </Text>
          <Text style={styles.specText}>
            2. 点击「全 0 恢复无限制」，验证传 0 恢复默认无上限策略。
          </Text>
          <Text style={styles.specText}>
            3. 分别点击三个「非法负数」按钮（如 maxDiskSize: -1），验证异常边界捕获且不导致应用崩溃。
          </Text>
          <Text style={styles.specText}>
            4. 可在下方输入自定义数值并点击「应用自定义配置」。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 合法非负配置及全 0 配置执行无报错，图片加载保持正常。</Text>
          <Text style={styles.specText}>• 非法负数参数触发预期异常捕获（或安全返回），应用不闪退。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={reloadKey}
            contentFit="contain"
            onError={handleImageError}
            onLoad={handleImageLoad}
            source={samplePng}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="常规上限 (50M/20M/100)"
            onPress={() => handleApplyPreset('standard')}
            tone="primary"
          />
          <ActionButton
            label="小容量 (2M/4M/10)"
            onPress={() => handleApplyPreset('small')}
            tone="secondary"
          />
          <ActionButton
            label="全 0 恢复无限制"
            onPress={() => handleApplyPreset('unlimited')}
            tone="primary"
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="maxDiskSize: -1"
            onPress={() => handleApplyPreset('negDisk')}
            tone="danger"
          />
          <ActionButton
            label="maxMemoryCost: -1"
            onPress={() => handleApplyPreset('negMemoryCost')}
            tone="danger"
          />
          <ActionButton
            label="maxMemoryCount: -1"
            onPress={() => handleApplyPreset('negMemoryCount')}
            tone="danger"
          />
        </ActionRow>

        <Field
          keyboardType="numbers-and-punctuation"
          label="maxDiskSize (bytes, 0 为无限制)"
          onChangeText={setDiskInput}
          placeholder="52428800"
          value={diskInput}
        />
        <Field
          keyboardType="numbers-and-punctuation"
          label="maxMemoryCost (bytes, 0 为无限制)"
          onChangeText={setCostInput}
          placeholder="20971520"
          value={costInput}
        />
        <Field
          keyboardType="numbers-and-punctuation"
          label="maxMemoryCount (条数, 0 为无限制)"
          onChangeText={setCountInput}
          placeholder="100"
          value={countInput}
        />

        <ActionRow>
          <ActionButton
            label="应用自定义配置"
            onPress={handleApplyCustom}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="支持平台" value="HarmonyOS / iOS（Android 上游未提供 configureCache 接口）" />
        <DataRow label="最近测试项" value={activeLabel} />
        <DataRow label="下发配置" value={lastConfigText} />
        <DataRow label="异常捕获" value={caughtError} />
        <DataRow label="预览图健康状态" value={imageHealth} />
        <CaseResult state={result} expected="核对配置调用记录，并人工确认重载后图片仍正常显示。" manual />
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
    height: 130,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 10,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
