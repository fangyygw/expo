import { StyleSheet, Text, View } from 'react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { AssetPreview, sampleUri, useImagePreview, verifyImage } from '../imageCases';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 96×160 的文件 URI 和 PNG Base64。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    const result = await manipulateAsync(await sampleUri(), [{ rotate: 90 }], {
      format: SaveFormat.PNG,
      base64: true,
    });
    return verifyImage(result, [96, 160], setPreview, true);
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
            {'1. 点击「用兼容接口旋转并保存」，用一次调用提交旋转动作和 PNG 保存选项。'}
          </Text>
          <Text style={styles.text}>{'2. 对照下方尺寸、缓存 URI 和预览。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 结果为 96 × 160，预览上蓝下橙。'}</Text>
          <Text style={styles.text}>{'• 返回可用缓存 URI 和 PNG Base64。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="用兼容方法旋转并保存">
        <ActionButton
          label="用兼容接口旋转并保存"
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
