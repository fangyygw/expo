import {
  AssetPreview,
  savePreview,
  useImagePreview,
  withContext,
  withRendered,
} from '../imageCases';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '输出是 200×120，保留原图。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext(async (context) => {
      if (Platform.OS !== 'web')
        throw new CaseConditionError(`官网 extent() 为 Web 专属（@platform web），当前平台（${Platform.OS}）不适用。`);
      context.extent({ width: 200, height: 120, originX: 0, originY: 0, backgroundColor: 'white' });
      return withRendered(context, (image) => savePreview(image, [200, 120], setPreview));
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'官网标注 Web 专属。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在 Web 点击「扩展画布到 200 × 120」，将原图放在画布左上角。'}
          </Text>
          <Text style={styles.text}>{'2. 查看右侧和底部留白，核对下方「尺寸」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• Web 显示 200 × 120，新露出的区域为白色。'}</Text>
          <Text style={styles.text}>{'• iOS / Android / HarmonyOS 显示「条件不满足」，不生成扩展图。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="调整画布范围">
        <ActionButton
          label="扩展画布到 200 × 120"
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
