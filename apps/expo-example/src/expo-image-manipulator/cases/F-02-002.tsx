import { StyleSheet, Text, View } from 'react-native';
import { SaveFormat } from 'expo-image-manipulator';
import {
  AssetPreview,
  savePreview,
  useImagePreview,
  withContext,
  withRendered,
} from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回缓存 URI 和 PNG Base64，预览显示原图。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext((context) =>
      withRendered(context, (image) =>
        savePreview(image, [160, 96], setPreview, { format: SaveFormat.PNG, base64: true })
      )
    );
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
            {'1. 点击「保存 PNG 和 Base64」，等待内置图片渲染并保存。'}
          </Text>
          <Text style={styles.text}>
            {'2. 检查预览、缓存 URI 和 Result 中的「返回 PNG Base64」。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 保存结果为 160 × 96，缓存 URI 非空。'}</Text>
          <Text style={styles.text}>{'• 返回 PNG 的 Base64 数据，预览正常显示。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="保存 PNG 并返回 Base64">
        <ActionButton
          label="保存 PNG 和 Base64"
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
