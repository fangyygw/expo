import { StyleSheet, Text, View } from 'react-native';
import { ImageManipulator } from 'expo-image-manipulator';
import { AssetPreview, savePreview, sampleUri, useImagePreview, withRendered } from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '上下文可用，未变换时尺寸仍是 160×96。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    const context = ImageManipulator.manipulate(await sampleUri());
    try {
      return await withRendered(context, async (sourceRef) => {
        const refContext = ImageManipulator.manipulate(sourceRef);
        try {
          sourceRef.release();
          return await withRendered(refContext, (image) =>
            savePreview(image, [160, 96], setPreview)
          );
        } finally {
          refContext.release();
        }
      });
    } finally {
      context.release();
    }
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
            {'1. 点击「创建上下文并预览」，页面用内置图片创建处理上下文，不排队变换。'}
          </Text>
          <Text style={styles.text}>{'2. 展开下方预览，核对「尺寸」和「缓存 URI」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 尺寸为 160 × 96，仍是左蓝右橙。'}</Text>
          <Text style={styles.text}>{'• 缓存 URI 非空，预览加载后结果才显示 PASS。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="创建图片处理上下文">
        <ActionButton
          label="创建上下文并预览"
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
