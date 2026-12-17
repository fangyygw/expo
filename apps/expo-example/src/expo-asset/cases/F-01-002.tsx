import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';

import { fixtures, loadAssetBatch, type AssetFixture } from '../probe';

const expected = '两张图片按传入顺序返回，尺寸与原图一致，且都能从本地缓存预览。';

export default function AssetBatchScenario() {
  const { state, run } = useCaseResult();
  const [images, setImages] = useState<Awaited<ReturnType<typeof loadAssetBatch>>>([]);
  const [loaded, setLoaded] = useState<string[]>([]);
  const [previewError, setPreviewError] = useState<string>();
  const [revision, setRevision] = useState(0);
  const running = state.phase === 'running';

  function verify(first: AssetFixture) {
    setRevision((value) => value + 1);
    setImages([]);
    setLoaded([]);
    setPreviewError(undefined);
    void run(async () => {
      const order = first === fixtures[0] ? fixtures : [fixtures[1], fixtures[0]];
      const results = await loadAssetBatch(order);
      setImages(results);
      return '返回顺序：' + results.map(({ fixture }) => fixture.label).join('、');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已打包两张内置 PNG。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「sample.png 在前」，等待两张缓存图片加载。'}</Text>
          <Text style={styles.text}>{'2. 观察排列和 Result 中的「返回顺序」。'}</Text>
          <Text style={styles.text}>{'3. 点击「app-icon.png 在前」，确认顺序颠倒。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 两个操作分别显示 sample.png 在前、app-icon.png 在前。'}
          </Text>
          <Text style={styles.text}>
            {'• 两张图的尺寸分别与原图一致，预览全部加载完成后才判定通过。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="批量加载图片">
        <ActionRow>
          {fixtures.map((fixture) => (
            <ActionButton
              key={fixture.name}
              label={fixture.label + ' 在前'}
              disabled={running}
              onPress={() => verify(fixture)}
            />
          ))}
        </ActionRow>
        {images.map(({ fixture, uri }) => (
          <View key={`${revision}:${fixture.name}`} style={styles.preview}>
            <Text style={styles.text}>{fixture.label}</Text>
            <Image
              accessibilityLabel={fixture.label}
              contentFit="contain"
              source={{ uri }}
              style={styles.image}
              onLoad={() =>
                setLoaded((previous) =>
                  previous.includes(fixture.name) ? previous : [...previous, fixture.name]
                )
              }
              onError={({ error }) => setPreviewError(fixture.label + '：' + (error || '加载失败'))}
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
                ? { phase: 'running', output: '等待两张缓存图片加载。' }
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
  preview: { height: 160, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
