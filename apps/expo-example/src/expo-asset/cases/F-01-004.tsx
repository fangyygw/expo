import { Asset, type AssetMetadata } from 'expo-asset';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import { DATA_PNG_MD5, DATA_PNG_URI, DATA_TEXT_URI, prepareStringPngUri } from '../probe';

const expected =
  'new Asset、fromURI（含 base64 下载与引用复用）、fromMetadata、fromModule(object) 均符合预期。';

export default function AssetFactoriesScenario() {
  const { state, run } = useCaseResult();
  const [previewUri, setPreviewUri] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [logs, setLogs] = useState<string[]>([]);
  const [revision, setRevision] = useState(0);
  const running = state.phase === 'running';

  function verify() {
    setRevision((value) => value + 1);
    setPreviewUri(undefined);
    setLoaded(false);
    setPreviewError(undefined);
    setLogs([]);
    void run(async () => {
      const steps: string[] = [];

      // 1. new Asset(descriptor)
      const constructed = new Asset({
        name: 'custom-desc',
        type: 'png',
        hash: DATA_PNG_MD5,
        uri: DATA_PNG_URI,
        width: 16,
        height: 16,
      });
      assertResult(
        constructed instanceof Asset &&
          constructed.name === 'custom-desc' &&
          constructed.type === 'png' &&
          constructed.hash === DATA_PNG_MD5 &&
          constructed.width === 16 &&
          constructed.height === 16,
        'new Asset(descriptor) 属性异常。'
      );
      steps.push('1. new Asset(descriptor): OK (' + constructed.name + '.' + constructed.type + ')');

      // 2. Asset.fromURI(uri) interning + base64/file download
      const fromDataA = Asset.fromURI(DATA_PNG_URI);
      const fromDataB = Asset.fromURI(DATA_PNG_URI);
      assertResult(fromDataA === fromDataB, 'Asset.fromURI 对相同 URI 未复用实例。');
      assertResult(fromDataA.type === 'png', 'Asset.fromURI 未正确解析 base64 MIME 类型 png。');
      const downloadableUri = prepareStringPngUri();
      const dlAssetA = Asset.fromURI(downloadableUri);
      const dlAssetB = Asset.fromURI(downloadableUri);
      assertResult(
        dlAssetA === dlAssetB && dlAssetA.type === 'png',
        'Asset.fromURI 实例复用或类型解析异常。'
      );
      await dlAssetA.downloadAsync();
      assertResult(
        dlAssetA.downloaded && typeof dlAssetA.localUri === 'string' && dlAssetA.localUri.length > 0,
        '字符串 URI 资源下载失败。'
      );
      steps.push('2. Asset.fromURI: interning=true, localUri=' + dlAssetA.localUri);

      // 3. URL-encoded UTF-8 data URI (empty extension path on HarmonyOS)
      if (String(Platform.OS) === 'harmony') {
        const textAsset = Asset.fromURI(DATA_TEXT_URI);
        assertResult(textAsset.type === '', 'UTF-8 data URI 的 type 应为空字符串。');
        await textAsset.downloadAsync();
        assertResult(
          textAsset.downloaded &&
            typeof textAsset.localUri === 'string' &&
            !textAsset.localUri.endsWith('.'),
          '空扩展名缓存路径不应带尾点。'
        );
        steps.push('3. Asset.fromURI(UTF-8 data URI): OK (无尾点) ' + textAsset.localUri);
      } else {
        steps.push('3. Asset.fromURI(UTF-8 data URI): 非 HarmonyOS 平台跳过空扩展名路径校验');
      }

      // 4. Asset.fromMetadata(meta)
      const meta: AssetMetadata = {
        httpServerLocation: '/assets',
        name: 'meta-fixture',
        hash: DATA_PNG_MD5,
        type: 'png',
        scales: [1],
        width: 16,
        height: 16,
        uri: DATA_PNG_URI,
      };
      const metaAssetA = Asset.fromMetadata(meta);
      const metaAssetB = Asset.fromMetadata(meta);
      assertResult(
        metaAssetA === metaAssetB &&
          metaAssetA.name === 'meta-fixture' &&
          metaAssetA.type === 'png' &&
          metaAssetA.width === 16 &&
          metaAssetA.height === 16,
        'Asset.fromMetadata 返回值或缓存复用异常。'
      );
      steps.push('4. Asset.fromMetadata: cacheHit=' + String(metaAssetA === metaAssetB));

      // 5. Asset.fromModule({ uri, width, height })
      const virtualAsset = Asset.fromModule({
        uri: 'https://example.com/demo/icon.png',
        width: 48,
        height: 48,
      });
      assertResult(
        virtualAsset.type === 'png' &&
          virtualAsset.width === 48 &&
          virtualAsset.height === 48 &&
          virtualAsset.uri === 'https://example.com/demo/icon.png',
        'Asset.fromModule(object) 属性解析异常。'
      );
      steps.push('5. Asset.fromModule(object): OK (48×48, type=png)');

      setLogs(steps);
      setPreviewUri(dlAssetA.localUri!);
      return steps.join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'无需联网；用例使用内置 16×16 base64 PNG 与 UTF-8 data URI。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「运行工厂方法验证」。'}</Text>
          <Text style={styles.text}>{'2. 核对步骤日志中 5 项断言结果与 base64 PNG 蓝青四格预览。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="构造与工厂方法">
        <ActionButton label="运行工厂方法验证" disabled={running} onPress={verify} />
        {logs.length > 0 ? (
          <View style={styles.logBox}>
            {logs.map((line) => (
              <Text key={line} selectable style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        {previewUri ? (
          <View style={styles.preview}>
            <Text style={styles.text}>{'base64 data URI 缓存预览 (16×16)'}</Text>
            <Image
              key={revision}
              accessibilityLabel="data-uri-preview"
              contentFit="contain"
              source={{ uri: previewUri }}
              style={styles.image}
              onLoad={() => setLoaded(true)}
              onDisplay={() => setLoaded(true)}
              onError={({ error }) => setPreviewError(error || 'data URI 图片加载失败。')}
            />
          </View>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            previewError
              ? { phase: 'error', output: previewError }
              : state.phase === 'success' && !loaded
                ? { phase: 'running', output: '等待 base64 图片预览加载。' }
                : state
          }
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    gap: 4,
    padding: 10,
  },
  logLine: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
  preview: { height: 140, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
