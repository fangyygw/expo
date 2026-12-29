import { StyleSheet, Text, View } from 'react-native';
import { AssetPreview, savePreview, useImagePreview, withContext } from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'ImageRef 标识为 image，尺寸 96×160，可保存预览。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext(async (context) => {
      const image = await context.rotate(90).renderAsync();
      try {
        if (image.nativeRefType !== 'image') throw new Error('未返回图片引用。');
        if (image.width !== 96 || image.height !== 160)
          throw new Error(`ImageRef 尺寸为 ${image.width}×${image.height}，预期 96×160。`);
        return await savePreview(image, [96, 160], setPreview);
      } finally {
        image.release();
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 sample.png（160 × 96），无需联网。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {
              '1. 点击「渲染已排队的旋转」。用例把 90° 旋转放入队列，再等待 renderAsync 返回图片引用。'
            }
          </Text>
          <Text style={styles.text}>{'2. 查看渲染结果的尺寸和预览方向。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回类型为 image 的引用，尺寸为 96 × 160。'}</Text>
          <Text style={styles.text}>{'• 预览显示上蓝下橙，文件可以打开。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="渲染排队的变换">
        <ActionButton
          label="渲染已排队的旋转"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <AssetPreview preview={preview} onResult={observe} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={previewState(state)} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
