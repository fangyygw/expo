import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View, Platform } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import {
  DATA_PNG_URI,
  fixtures,
  loadAssetBatch,
  prepareStringPngUri,
  type AssetFixture,
} from '../probe';

type PreviewItem = { key: string; label: string; uri: string };

const expected =
  'number[] 按传入顺序返回，单个 number 与字符串 data URI 均可下载并渲染预览。';

export default function AssetBatchScenario() {
  const { state, run } = useCaseResult();
  const [images, setImages] = useState<PreviewItem[]>([]);
  const [loaded, setLoaded] = useState<string[]>([]);
  const [previewError, setPreviewError] = useState<string>();
  const [revision, setRevision] = useState(0);
  const running = state.phase === 'running';

  function resetPreview() {
    setRevision((value) => value + 1);
    setImages([]);
    setLoaded([]);
    setPreviewError(undefined);
  }

  function verifyBatch(first: AssetFixture) {
    resetPreview();
    void run(async () => {
      const order = first === fixtures[0] ? fixtures : [fixtures[1], fixtures[0]];
      const results = await loadAssetBatch(order);
      setImages(
        results.map(({ fixture, uri }) => ({
          key: fixture.name,
          label: fixture.label + ' (' + fixture.width + '×' + fixture.height + ')',
          uri,
        }))
      );
      return 'number[] 返回顺序：' + results.map(({ fixture }) => fixture.label).join(' → ');
    });
  }

  function verifySingle() {
    resetPreview();
    void run(async () => {
      const fixture = fixtures[0];
      const assets = await Asset.loadAsync(fixture.moduleId);
      assertResult(assets.length === 1, '单个 number 参数应返回长度为 1 的数组。');
      const asset = assets[0];
      assertResult(
        asset?.downloaded &&
          typeof asset.localUri === 'string' &&
          asset.name === fixture.name &&
          asset.width === fixture.width &&
          asset.height === fixture.height,
        '单个资源加载属性或缓存路径不符。'
      );
      setImages([
        {
          key: 'single',
          label: '单个 number · ' + fixture.label,
          uri: asset.localUri,
        },
      ]);
      return '单个 number：' + asset.name + '.' + asset.type + '\nlocalUri：' + asset.localUri;
    });
  }

  function verifyDataUri() {
    resetPreview();
    void run(async () => {
      if (Platform.OS === 'android') {
        let dataRejected = false;
        try {
          await Asset.fromModule({ uri: DATA_PNG_URI, width: 16, height: 16 }).downloadAsync();
        } catch {
          dataRejected = true;
        }
        assertResult(dataRejected, 'Android OkHttp 预期应拒绝 data: URI。');
        const targetUri = prepareStringPngUri();
        const assets = await Asset.loadAsync(targetUri);
        assertResult(assets.length === 1, '字符串 URI 参数应返回长度为 1 的数组。');
        const asset = assets[0];
        assertResult(
          asset?.downloaded && typeof asset.localUri === 'string' && asset.type === 'png',
          'file:// 字符串 URI 加载结果或类型不符。'
        );
        setImages([
          {
            key: 'data-uri',
            label: '字符串 PNG URI (16×16 · Android file://)',
            uri: asset.localUri,
          },
        ]);
        return (
          'Android 已确认 OkHttp 拒绝 data: URI，并完成 file:// 单字符串 URI 加载\n类型：' +
          asset.type +
          '\nlocalUri：' +
          asset.localUri
        );
      }
      const assets = await Asset.loadAsync(DATA_PNG_URI);
      assertResult(assets.length === 1, '字符串 URI 参数应返回长度为 1 的数组。');
      const asset = assets[0];
      assertResult(
        asset?.downloaded && typeof asset.localUri === 'string' && asset.type === 'png',
        'data URI 加载结果或类型不符。'
      );
      setImages([
        {
          key: 'data-uri',
          label: '字符串 data URI (16×16 PNG)',
          uri: asset.localUri,
        },
      ]);
      return '字符串 URI 类型：' + asset.type + '\nlocalUri：' + asset.localUri;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已打包两张内置 PNG，并内置 16×16 PNG data URI。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 分别点击「sample.png 在前」与「app-icon.png 在前」核对 number[] 顺序。'}</Text>
          <Text style={styles.text}>{'2. 点击「单个 number」，确认返回单元素数组并显示预览。'}</Text>
          <Text style={styles.text}>{'3. 点击「字符串 data URI」，确认 base64 PNG 下载并显示蓝青四格预览。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="批量与多形态加载">
        <ActionRow>
          {fixtures.map((fixture) => (
            <ActionButton
              key={fixture.name}
              label={fixture.label + ' 在前'}
              disabled={running}
              onPress={() => verifyBatch(fixture)}
            />
          ))}
          <ActionButton
            label="单个 number"
            tone="secondary"
            disabled={running}
            onPress={verifySingle}
          />
          <ActionButton
            label="字符串 data URI"
            tone="secondary"
            disabled={running}
            onPress={verifyDataUri}
          />
        </ActionRow>
        {images.map((item) => (
          <View key={`${revision}:${item.key}`} style={styles.preview}>
            <Text style={styles.text}>{item.label}</Text>
            <Image
              accessibilityLabel={item.label}
              contentFit="contain"
              source={{ uri: item.uri }}
              style={styles.image}
              onLoad={() =>
                setLoaded((previous) =>
                  previous.includes(item.key) ? previous : [...previous, item.key]
                )
              }
              onDisplay={() =>
                setLoaded((previous) =>
                  previous.includes(item.key) ? previous : [...previous, item.key]
                )
              }
              onError={({ error }) => setPreviewError(item.label + '：' + (error || '加载失败'))}
            />
          </View>
        ))}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            previewError
              ? { phase: 'error', output: previewError }
              : state.phase === 'success' && loaded.length !== images.length
                ? { phase: 'running', output: '等待缓存图片加载。' }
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
  preview: { height: 150, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
