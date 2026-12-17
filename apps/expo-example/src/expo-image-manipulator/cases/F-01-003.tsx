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

const expected = '只保留选区，尺寸为 80×48。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext(async (context) => {
      context.crop({ originX: 0, originY: 0, width: 80, height: 48 });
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
          <Text style={styles.text}>{'1. 点击「裁剪左上角」，从原图坐标 (0, 0) 取 80 × 48。'}</Text>
          <Text style={styles.text}>{'2. 在结果区核对尺寸，并观察右侧橙色区域是否已被裁掉。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 尺寸为 80 × 48。'}</Text>
          <Text style={styles.text}>{'• 预览保留左上角的蓝色区域，中央白圆只剩左上部分。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="裁剪图片">
        <ActionButton
          label="裁剪左上角"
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
