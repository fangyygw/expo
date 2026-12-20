import { useAssets } from 'expo-asset';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import { fixtures } from '../probe';

const moduleIds = [fixtures[0].moduleId, fixtures[1].moduleId];
const expected =
  'useAssets 初始返回 [undefined, undefined]，随后转为 [Asset[], undefined] 且图片可预览。';

export default function UseAssetsHookScenario() {
  const [assets, hookError] = useAssets(moduleIds);
  const initialSnapshotRef = useRef<string>(
    'assets=' + (assets === undefined ? 'undefined' : 'defined') +
      ', error=' + (hookError === undefined ? 'undefined' : hookError.message)
  );
  const { state, run } = useCaseResult();
  const [loaded, setLoaded] = useState<string[]>([]);
  const [previewError, setPreviewError] = useState<string>();

  function verify() {
    void run(async () => {
      assertResult(
        initialSnapshotRef.current === 'assets=undefined, error=undefined',
        '初始状态应为 [undefined, undefined]，实际为 ' + initialSnapshotRef.current
      );
      assertResult(!hookError, 'useAssets 返回错误：' + (hookError?.message ?? ''));
      assertResult(Array.isArray(assets) && assets.length === 2, 'useAssets 尚未返回 2 个资源。');
      const lines: string[] = [];
      fixtures.forEach((fixture, i) => {
        const asset = assets[i];
        assertResult(
          asset?.downloaded &&
            typeof asset.localUri === 'string' &&
            asset.name === fixture.name &&
            asset.width === fixture.width &&
            asset.height === fixture.height,
          fixture.label + ' Hook 返回属性不符。'
        );
        lines.push(
          '资源 ' + i + ': ' + asset.name + ' (' + asset.width + '×' + asset.height + ')'
        );
      });
      return [
        '初始快照: [undefined, undefined]',
        '当前状态: [Asset[2], undefined]',
        ...lines,
      ].join('\n');
    });
  }

  const stateSummary = hookError
    ? 'error: ' + hookError.message
    : assets
      ? '[Asset[' + assets.length + '], undefined]'
      : '[undefined, undefined]';

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'页面挂载时调用 useAssets([sample.png, app-icon.png])。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 观察初始快照记录是否为 [undefined, undefined]。'}</Text>
          <Text style={styles.text}>{'2. 等待两张图片预览加载后点击「校验 Hook 状态」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="useAssets Hook 状态流">
        <View style={styles.logBox}>
          <Text selectable style={styles.logLine}>{'1. 初始快照: ' + initialSnapshotRef.current}</Text>
          <Text selectable style={styles.logLine}>{'2. 当前状态: ' + stateSummary}</Text>
          <Text selectable style={styles.logLine}>{'3. 预览已加载: ' + loaded.length + ' / 2'}</Text>
        </View>
        {assets?.map((asset, index) => {
          const fixture = fixtures[index];
          if (!fixture || !asset.localUri) return null;
          return (
            <View key={fixture.name} style={styles.preview}>
              <Text style={styles.text}>{fixture.label}</Text>
              <Image
                accessibilityLabel={fixture.label}
                contentFit="contain"
                source={{ uri: asset.localUri }}
                style={styles.image}
                onLoad={() =>
                  setLoaded((prev) => (prev.includes(fixture.name) ? prev : [...prev, fixture.name]))
                }
                onError={({ error }) => setPreviewError(fixture.label + '：' + (error || '加载失败'))}
              />
            </View>
          );
        })}
        <ActionButton
          label="校验 Hook 状态"
          disabled={!assets && !hookError}
          onPress={verify}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            previewError
              ? { phase: 'error', output: previewError }
              : state.phase === 'success' && loaded.length < 2
                ? { phase: 'running', output: '等待 Hook 图片预览完成。' }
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
  preview: { height: 140, padding: 10, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
