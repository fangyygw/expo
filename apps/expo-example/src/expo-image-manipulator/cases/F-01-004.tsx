import { StyleSheet, Text, View } from 'react-native';
import { FlipType } from 'expo-image-manipulator';
import {
  AssetPreview,
  savePreview,
  useImagePreview,
  withContext,
  withRendered,
} from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '图片宽高不变，左右颜色互换。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext(async (context) => {
      context.flip(FlipType.Horizontal);
      return withRendered(context, (image) => savePreview(image, [160, 96], setPreview));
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
          <Text style={styles.text}>{'1. 点击「水平翻转」，等待结果预览。'}</Text>
          <Text style={styles.text}>{'2. 与原图左蓝右橙的配色比较，并检查下方「尺寸」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 颜色位置变成左橙右蓝，白圆仍在中间。'}</Text>
          <Text style={styles.text}>{'• 尺寸保持 160 × 96，预览可正常打开。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="水平翻转">
        <ActionButton
          label="水平翻转"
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
