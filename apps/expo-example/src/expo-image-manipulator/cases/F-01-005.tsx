import { StyleSheet, Text, View } from 'react-native';
import {
  AssetPreview,
  savePreview,
  useImagePreview,
  withContext,
  withRendered,
} from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '保持宽高比，结果为 80×48。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext(async (context) => {
      context.resize({ width: 80 });
      return withRendered(context, (image) => savePreview(image, [80, 48], setPreview));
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
          <Text style={styles.text}>{'1. 点击「缩放宽度到 80」。用例只传 width，等待预览。'}</Text>
          <Text style={styles.text}>{'2. 查看「尺寸」，再观察白圆是否仍为圆形。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 宽度为 80，高度按原图比例变为 48。'}</Text>
          <Text style={styles.text}>{'• 颜色方向保持左蓝右橙，预览加载成功。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="缩放图片">
        <ActionButton
          label="缩放宽度到 80"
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
