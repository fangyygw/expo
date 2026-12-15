import { CaseResult } from '@/src/registry';
import { Image, type ImageLoadEventData } from 'expo-image';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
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

type InspectionInfo = {
  hasImageRef: boolean;
  isNonNull: boolean;
  valueType: string;
  constructorName: string;
  sameAsImageRef: boolean;
  hasNativeViewRef: boolean;
  platform: string;
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '校验通过' };
  if (phase === 'error') return { tone: 'danger', text: '校验失败' };
  if (phase === 'running') return { tone: 'signal', text: '检测中' };
  return { tone: 'neutral', text: '待检测' };
}

export default function F06003() {
  const imageRef = useRef<Image>(null);
  const [useAltAsset, setUseAltAsset] = useState(false);
  const [checkCount, setCheckCount] = useState(0);
  const [inspection, setInspection] = useState<InspectionInfo | null>(null);
  const [result, setResult] = useState<AsyncResultState>({ phase: 'idle' });

  const handleInspect = () => {
    try {
      const instance = imageRef.current;
      if (!instance) {
        setInspection({
          hasImageRef: false,
          isNonNull: false,
          valueType: 'null',
          constructorName: '-',
          sameAsImageRef: false,
          hasNativeViewRef: false,
          platform: Platform.OS,
        });
        setResult({
          phase: 'error',
          output: 'imageRef.current 为 null，无法调用 getAnimatableRef()',
        });
        return;
      }

      const animatableRef: unknown = instance.getAnimatableRef();
      const isNonNull = animatableRef !== null && animatableRef !== undefined;
      const valueType = animatableRef === null ? 'null' : typeof animatableRef;
      const constructorName = isNonNull && typeof animatableRef === 'object'
        ? (animatableRef as { constructor?: { name?: string } }).constructor?.name ?? 'Object'
        : String(animatableRef);
      const sameAsImageRef = animatableRef === instance;
      const hasNativeViewRef = isNonNull
        && typeof animatableRef === 'object'
        && 'nativeViewRef' in animatableRef;

      const info: InspectionInfo = {
        hasImageRef: true,
        isNonNull,
        valueType,
        constructorName,
        sameAsImageRef,
        hasNativeViewRef,
        platform: Platform.OS,
      };

      setInspection(info);
      setCheckCount(n => n + 1);
      setResult({
        phase: isNonNull && valueType === 'object' && (Platform.OS === 'web' || sameAsImageRef) ? 'success' : 'error',
        output: JSON.stringify(
          {
            method: 'ref.current.getAnimatableRef()',
            checkIndex: checkCount + 1,
            ...info,
            relationDescription: sameAsImageRef
              ? '原生平台返回 Image 组件实例自身 (animatableRef === ref.current)'
              : '返回容器节点引用 (animatableRef !== ref.current)',
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleLoad = (event: ImageLoadEventData) => {
    if (checkCount === 0) {
      setResult({
        phase: 'idle',
        output: `图片已加载 (${event.source.width}×${event.source.height})，可点击「调用 getAnimatableRef()」检查引用`,
      });
    }
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已渲染带 ref 的 {'<Image>'} 组件并加载内置本地图片，无需网络连接。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「调用 getAnimatableRef()」获取动画组件引用并检视返回信息。</Text>
          <Text style={styles.specText}>2. 切换预览图片源后再次点击「调用 getAnimatableRef()」，确认引用持续有效。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 返回值非空（isNonNull = true），类型为 object，调用过程无异常。</Text>
          <Text style={styles.specText}>• 在原生平台上返回值为 Image 组件实例自身（sameAsImageRef = true），Result 展示完整类型与关系。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            ref={imageRef}
            contentFit="contain"
            onLoad={handleLoad}
            source={useAltAsset ? appIconPng : samplePng}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="调用 getAnimatableRef()"
            onPress={handleInspect}
            tone="primary"
          />
          <ActionButton
            label={useAltAsset ? '切回 sample.png' : '切至 app-icon.png'}
            onPress={() => setUseAltAsset(prev => !prev)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="运行平台" value={inspection?.platform ?? Platform.OS} />
        <DataRow
          label="返回值是否非空"
          value={inspection ? String(inspection.isNonNull) : '-'}
        />
        <DataRow
          label="类型 / 构造函数"
          value={
            inspection
              ? `${inspection.valueType} (${inspection.constructorName})`
              : '-'
          }
        />
        <DataRow
          label="与 ref.current 相同"
          value={inspection ? String(inspection.sameAsImageRef) : '-'}
        />
        <DataRow label="检测次数" value={String(checkCount)} />
        <CaseResult state={result} expected="返回非空对象；在原生平台上，该对象应与 Image 实例相同。" />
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
});
