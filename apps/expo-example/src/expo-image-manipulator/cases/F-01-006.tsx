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

const expected = '结果恢复原尺寸和图案。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext(async (context) => {
      context.resize({ width: 80 }).rotate(90).reset();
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
          <Text style={styles.text}>
            {'1. 点击「排队变换并重置」。用例先排队缩放到宽 80、旋转 90°，再调用 reset 并渲染。'}
          </Text>
          <Text style={styles.text}>{'2. 查看预览和尺寸，判断是否仍是原图。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 结果为 160 × 96，而不是已旋转的竖图。'}</Text>
          <Text style={styles.text}>{'• 配色保持左蓝右橙，说明排队变换未应用到结果。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="重置排队的变换">
        <ActionButton
          label="排队变换并重置"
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
