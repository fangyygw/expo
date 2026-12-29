import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { imageLoaderProbe } from '../../modules/image-loader-probe';
import { CaseConditionError, CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, palette } from '../ui';
import type { ImageLoaderCaseSpec } from './config';

type ProbeResult = {
  message: string;
  preview?: string;
};

function parseProbeResult(raw: string): ProbeResult {
  try {
    const parsed = JSON.parse(raw) as Partial<ProbeResult>;
    if (typeof parsed.message === 'string') {
      return {
        message: parsed.message,
        preview: typeof parsed.preview === 'string' ? parsed.preview : undefined,
      };
    }
  } catch {
    // Plain text fallback
  }
  return { message: raw };
}

export function ImageLoaderCase({ spec }: { spec: ImageLoaderCaseSpec }) {
  const { state, run } = useCaseResult();
  const [previewUri, setPreviewUri] = useState<string>();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            {spec.precondition ?? 'HarmonyOS 宿主已注册 ImageLoader 原生探针；iOS / Android 运行时将提示条件不满足（无公开 JS API，原生解码由 expo-image / expo-image-manipulator 用例验证）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>{spec.steps}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <ActionButton
          label="运行用例"
          disabled={state.phase === 'running'}
          onPress={() => {
            setPreviewUri(undefined);
            void run(async () => {
              if (!imageLoaderProbe) {
                throw new CaseConditionError(
                  String(Platform.OS) !== 'harmony'
                    ? `expo-image-loader 为原生内部图片加载服务接口（无公开 JS API）；本用例依赖的 ExpoExampleImageLoaderProbe 原生探针仅在 HarmonyOS 宿主提供，当前平台（${Platform.OS}）不适用（Android / iOS 请通过 expo-image 与 expo-image-manipulator 用例验证原生解码能力）。`
                    : '原生探针未注册，请重新构建并安装 HarmonyOS HAP。'
                );
              }
              const parsed = parseProbeResult(await imageLoaderProbe.runCase(spec.id));
              setPreviewUri(parsed.preview);
              return parsed.message;
            });
          }}
        />
        {state.phase === 'success' && previewUri
          ? (
              <View style={styles.previewBox}>
                <Image
                  accessibilityLabel="原生解码预览"
                  resizeMode="contain"
                  source={{ uri: previewUri }}
                  style={styles.previewImage}
                />
              </View>
            )
          : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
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
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    height: 120,
    justifyContent: 'center',
    padding: 10,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
