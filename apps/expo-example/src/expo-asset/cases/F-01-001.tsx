import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import { downloadWithCache, fixtures, type AssetFixture } from '../probe';

const expected =
  'Asset 8 个属性类型正确，并发/重复 downloadAsync 返回同一实例与缓存 URI，缓存图片可预览。';

export default function AssetCacheScenario() {
  const { state, run } = useCaseResult();
  const [fixture, selectFixture] = useState<AssetFixture>(fixtures[0]);
  const [uri, setUri] = useState<string>();
  const [logs, setLogs] = useState<string[]>([]);
  const [previewError, setPreviewError] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [revision, setRevision] = useState(0);
  const running = state.phase === 'running';

  function select(next: AssetFixture) {
    selectFixture(next);
    setHasRun(false);
    setUri(undefined);
    setLogs([]);
    setPreviewError(undefined);
    setLoaded(false);
  }

  function verify() {
    setRevision((value) => value + 1);
    setHasRun(true);
    setUri(undefined);
    setLogs([]);
    setPreviewError(undefined);
    setLoaded(false);
    void run(async () => {
      const { asset, firstUri } = await downloadWithCache(fixture);
      assertResult(asset.name === fixture.name, 'asset.name 不匹配。');
      assertResult(asset.type === 'png', 'asset.type 应为 png。');
      assertResult(asset.hash === null || asset.hash.length > 0, 'asset.hash 格式异常。');
      assertResult(typeof asset.uri === 'string' && asset.uri.length > 0, 'asset.uri 为空。');
      assertResult(asset.localUri === firstUri, 'asset.localUri 与首次下载结果不一致。');
      assertResult(asset.width === fixture.width, 'asset.width 与原图不一致。');
      assertResult(asset.height === fixture.height, 'asset.height 与原图不一致。');
      assertResult(asset.downloaded === true, 'asset.downloaded 应为 true。');

      const lines = [
        'name: ' + asset.name,
        'type: ' + asset.type,
        'hash: ' + (asset.hash ?? 'null'),
        'uri: ' + asset.uri,
        'localUri: ' + asset.localUri,
        'width: ' + String(asset.width),
        'height: ' + String(asset.height),
        'downloaded: ' + String(asset.downloaded),
        '并发去重 & 重复下载复用: 通过',
      ];
      setLogs(lines);
      setUri(firstUri);
      return lines.join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已打包 sample.png（160×96）和 app-icon.png（1024×1024）。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 选择「sample.png」，点击「运行用例」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对 8 个 Asset 属性（name/type/hash/uri/localUri/width/height/downloaded）与并发去重日志。'}
          </Text>
          <Text style={styles.text}>{'3. 切换到「app-icon.png」重复运行，确认尺寸与预览匹配。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="本地图片缓存与属性">
        <View style={styles.preview}>
          <Image
            key={uri ? `cached:${revision}:${uri}` : fixture.label}
            accessibilityLabel={fixture.label}
            contentFit="contain"
            source={uri ? { uri } : fixture.moduleId}
            style={styles.image}
            onLoad={() => {
              if (uri) setLoaded(true);
            }}
            onError={({ error }) => {
              if (uri) setPreviewError(error || '缓存图片加载失败。');
            }}
          />
        </View>
        <ActionRow>
          {fixtures.map((item) => (
            <ActionButton
              key={item.name}
              label={item.label}
              tone={item === fixture ? 'primary' : 'secondary'}
              disabled={running}
              onPress={() => select(item)}
            />
          ))}
          <ActionButton label="运行用例" disabled={running} onPress={verify} />
        </ActionRow>
        {logs.length > 0 ? (
          <View style={styles.logBox}>
            {logs.map((line) => (
              <Text key={line} selectable style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            previewError
              ? { phase: 'error', output: previewError }
              : !hasRun
                ? { phase: 'idle' }
                : state.phase === 'success' && !loaded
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
  preview: {
    height: 180,
    padding: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: palette.canvas,
  },
  image: { flex: 1 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    gap: 3,
    padding: 10,
  },
  logLine: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
