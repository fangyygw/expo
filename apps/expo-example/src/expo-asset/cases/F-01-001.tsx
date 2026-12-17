import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import { downloadWithCache, fixtures, type AssetFixture } from '../probe';

const expected = '图片尺寸与原图一致，两次下载返回同一个本地 URI，缓存图片可以显示。';

export default function AssetCacheScenario() {
  const { state, run } = useCaseResult();
  const [fixture, selectFixture] = useState<AssetFixture>(fixtures[0]);
  const [uri, setUri] = useState<string>();
  const [previewError, setPreviewError] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [revision, setRevision] = useState(0);
  const running = state.phase === 'running';

  function select(next: AssetFixture) {
    selectFixture(next);
    setHasRun(false);
    setUri(undefined);
    setPreviewError(undefined);
    setLoaded(false);
  }

  function verify() {
    setRevision((value) => value + 1);
    setHasRun(true);
    setUri(undefined);
    setPreviewError(undefined);
    setLoaded(false);
    void run(async () => {
      const { asset, firstUri } = await downloadWithCache(fixture);
      assertResult(
        asset.width === fixture.width && asset.height === fixture.height && asset.type === 'png',
        '缓存图片的尺寸或类型与原始 PNG 不一致。'
      );
      setUri(firstUri);
      return [
        fixture.label + ' · ' + asset.width + ' × ' + asset.height,
        '首次下载 URI：' + firstUri,
        '重复下载 URI：' + asset.localUri,
      ].join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已打包 sample.png 和 app-icon.png。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 选择「sample.png」，查看原图后点击「运行用例」。'}</Text>
          <Text style={styles.text}>
            {'2. 在执行结果里对比「首次下载 URI」和「重复下载 URI」，并检查缓存预览。'}
          </Text>
          <Text style={styles.text}>
            {'3. 切换到「app-icon.png」，重复运行，并与第一张图的尺寸区分。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• sample.png 显示 160 × 96，app-icon.png 显示 1024 × 1024。'}
          </Text>
          <Text style={styles.text}>
            {'• 同一张图的两次下载 URI 一致且非空，预览与选中的图片一致。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="本地图片缓存">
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
});
