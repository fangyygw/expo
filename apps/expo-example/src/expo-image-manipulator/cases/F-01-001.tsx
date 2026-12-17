import { Image } from 'expo-image';
import { ImageManipulator } from 'expo-image-manipulator';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  AssetPreview,
  sample,
  savePreview,
  useImagePreview,
  withContext,
  withRendered,
} from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const resizeExpected = '缩放图为 30 × 20，预览仍是左蓝右橙。';
const rotateExpected = '旋转图为 20 × 30，预览变成上蓝下橙。';

export default function TestCase() {
  const resize = useCaseResult();
  const rotate = useCaseResult();
  const [resized, setResized, observeResize, resizePreviewState] = useImagePreview();
  const [rotated, setRotated, observeRotate, rotatePreviewState] = useImagePreview();
  const [rotationStarted, setRotationStarted] = useState(false);
  const resizeResult = resizePreviewState(resize.state);
  const rotateResult = rotatePreviewState(rotate.state);
  const busy = resize.state.phase === 'running' || rotate.state.phase === 'running';
  const result = rotationStarted
    ? rotateResult
    : resizeResult.phase === 'success'
      ? { phase: 'idle' as const, output: '缩放已通过。请继续执行顺时针旋转。' }
      : resizeResult;

  function resizeSample() {
    setRotationStarted(false);
    setResized(undefined);
    setRotated(undefined);
    void resize.run(() =>
      withContext(async (context) => {
        context.resize({ width: 30, height: 20 });
        return withRendered(context, (image) => savePreview(image, [30, 20], setResized));
      })
    );
  }

  function rotateSample() {
    if (!resized || resizeResult.phase !== 'success') return;
    setRotationStarted(true);
    setRotated(undefined);
    void rotate.run(async () => {
      const context = ImageManipulator.manipulate(resized.uri);
      try {
        context.rotate(90);
        return await withRendered(context, (image) => savePreview(image, [20, 30], setRotated));
      } finally {
        context.release();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用内置 sample.png，原图为 160 × 96，左蓝右橙，中间有白圆。无需联网。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 先看「原图」，记下左右颜色和 160 × 96 的尺寸。'}</Text>
          <Text style={styles.text}>
            {
              '2. 点「缩放到 30 × 20」。在「缩放结果」核对尺寸和颜色；缩放预览加载成功后，旋转按钮才可点。'
            }
          </Text>
          <Text style={styles.text}>
            {'3. 点「顺时针旋转 90°」。对比两张结果图，确认宽高互换，颜色从左右排列变成上下排列。'}
          </Text>
          <Text style={styles.text}>
            {'4. 再点「缩放到 30 × 20」。确认旧旋转结果清空，可以重新执行第二阶段。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 缩放结果为 30 × 20，左蓝右橙。'}</Text>
          <Text style={styles.text}>{'• 旋转结果为 20 × 30，上蓝下橙。'}</Text>
          <Text style={styles.text}>
            {'• 两张预览都加载成功且尺寸正确时，最终结果才显示 PASS。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="操作与对比预览">
        <Text style={styles.heading}>原图 · 160 × 96</Text>
        <Image source={sample} contentFit="contain" style={styles.original} />
        <ActionButton label="缩放到 30 × 20" disabled={busy} onPress={resizeSample} />
        {resized && <Text style={styles.heading}>缩放结果</Text>}
        <AssetPreview preview={resized} onResult={observeResize} />
        <ActionButton
          label="顺时针旋转 90°"
          disabled={busy || !resized || resizeResult.phase !== 'success'}
          onPress={rotateSample}
        />
        {rotated && <Text style={styles.heading}>旋转结果</Text>}
        <AssetPreview preview={rotated} onResult={observeRotate} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <DataRow label="步骤 2 · 缩放" value={resizeResult.output ?? '待执行'} />
        <CaseResult expected={`${resizeExpected} ${rotateExpected}`} state={result} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  original: { height: 100, backgroundColor: palette.canvas, borderRadius: 8 },
});
