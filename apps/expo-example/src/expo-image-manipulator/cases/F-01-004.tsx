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
import { ActionButton, ActionRow, Panel, palette } from '../../ui';

const expected = '图片宽高不变，水平翻转左右互换，垂直翻转上下互换。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify(flipType: FlipType) {
    return withContext(async (context) => {
      context.flip(flipType);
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
          <Text style={styles.text}>{'1. 点击「水平翻转」，等待结果预览并核对左右颜色互换。'}</Text>
          <Text style={styles.text}>{'2. 点击「垂直翻转」，核对垂直方向翻转结果和「尺寸」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 水平翻转后颜色变成左橙右蓝，白圆仍在中间。'}</Text>
          <Text style={styles.text}>{'• 垂直翻转正常渲染，两次尺寸均保持 160 × 96。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="翻转图片">
        <ActionRow>
          <ActionButton
            label="水平翻转"
            disabled={state.phase === 'running'}
            onPress={() => void run(() => verify(FlipType.Horizontal))}
          />
          <ActionButton
            label="垂直翻转"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(() => verify(FlipType.Vertical))}
          />
        </ActionRow>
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
