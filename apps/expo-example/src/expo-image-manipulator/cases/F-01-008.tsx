import { StyleSheet, Text, View } from 'react-native';
import { FlipType } from 'expo-image-manipulator';
import { AssetPreview, savePreview, useImagePreview, withRendered } from '../imageCases';
import { useImageManipulator } from 'expo-image-manipulator';
import { useAssets } from 'expo-asset';
import { sample } from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel, palette } from '../../ui';

const expected = 'Hook 上下文可渲染，宽高仍为 160×96。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  const [assets, error] = useAssets(sample);
  const uri = assets?.[0]?.localUri;
  const context = useImageManipulator(uri ?? '');

  async function verify() {
    context.reset().flip(FlipType.Horizontal);
    return withRendered(context, (image) => savePreview(image, [160, 96], setPreview));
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
            {'1. 等待内置图片准备完成，直到「用 Hook 翻转图片」可点击。'}
          </Text>
          <Text style={styles.text}>{'2. 点击按钮，核对预览的颜色和「尺寸」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• Hook 渲染出的图片左橙右蓝，尺寸仍为 160 × 96。'}</Text>
          <Text style={styles.text}>{'• 缓存预览加载成功后结果为 PASS。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="图片处理 Hook">
        {!uri && (
          <Note>{error ? `内置图片加载失败：${error.message}` : '正在准备本地图片…'}</Note>
        )}
        <ActionButton
          label="用 Hook 翻转图片"
          disabled={state.phase === 'running' || !uri}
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
