import { File } from 'expo-file-system';
import { Platform, StyleSheet, Text, View } from 'react-native';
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

const expected = '返回缓存 URI 和 PNG Base64，同时验证 JPEG/WEBP 编码，预览显示原图。';

function cleanupTemp(uri: string | undefined) {
  if (!uri?.startsWith('file:')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('清理临时编码文件失败', error);
  }
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [preview, setPreview, observe, previewState] = useImagePreview();
  async function verify() {
    return withContext((context) =>
      withRendered(context, async (image) => {
        const pngMsg = await savePreview(image, [160, 96], setPreview, {
          format: SaveFormat.PNG,
          base64: true,
        });
        if (Platform.OS === 'web') {
          return pngMsg;
        }
        let jpegUri: string | undefined;
        let webpUri: string | undefined;
        try {
          const jpeg = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.5 });
          jpegUri = jpeg.uri;
          if (!jpeg.uri || jpeg.width !== 160 || jpeg.height !== 96) {
            throw new Error(`JPEG 保存尺寸异常：${jpeg.width}×${jpeg.height}`);
          }
          const jpegSize = new File(jpeg.uri).size;
          if (!(jpegSize > 0)) throw new Error('JPEG 保存文件为空。');

          const webp = await image.saveAsync({ format: SaveFormat.WEBP, compress: 0.8 });
          webpUri = webp.uri;
          if (!webp.uri || webp.width !== 160 || webp.height !== 96) {
            throw new Error(`WEBP 保存尺寸异常：${webp.width}×${webp.height}`);
          }
          const webpSize = new File(webp.uri).size;
          if (!(webpSize > 0)) throw new Error('WEBP 保存文件为空。');

          return `${pngMsg} JPEG(0.5)=${jpegSize}B，WEBP(0.8)=${webpSize}B。`;
        } finally {
          cleanupTemp(jpegUri);
          cleanupTemp(webpUri);
        }
      })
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
            {'1. 点击「保存 PNG 和 Base64」，等待内置图片渲染并分别保存为 PNG、JPEG 和 WEBP。'}
          </Text>
          <Text style={styles.text}>
            {'2. 检查预览、缓存 URI 和 Result 中的 Base64 及 JPEG/WEBP 字节大小。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 保存结果为 160 × 96，缓存 URI 非空。'}</Text>
          <Text style={styles.text}>
            {'• 返回 PNG 的 Base64 数据，JPEG/WEBP 文件非空并自动清理，预览正常显示。'}
          </Text>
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
