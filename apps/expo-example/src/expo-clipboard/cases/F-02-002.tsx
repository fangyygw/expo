import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Image } from 'expo-image';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '图片尺寸一致，data URI MIME 格式随请求变化。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [image, setImage] = useState<Clipboard.ClipboardImage>();
  async function read(format: 'png' | 'jpeg') {
    setImage(undefined);
    const result = await Clipboard.getImageAsync({
      format,
      ...(format === 'jpeg' ? { jpegQuality: 0.6 } : {}),
    });
    if (!result) throw new CaseConditionError('请先复制内置测试图片。');
    if (
      !result.data.startsWith('data:image/' + format + ';base64,') ||
      result.size.width !== 160 ||
      result.size.height !== 96
    )
      throw new Error('图片格式或尺寸和预期不符。');
    setImage(result);
    return format.toUpperCase() + ' · 160 × 96';
  }
  async function verify() {
    return read('png');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'请使用测试剪贴板内容。写入操作会替换当前剪贴板。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 先在「复制内置 PNG」用例写入样本，回到本页点「读取 PNG」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点「读取 JPEG」，观察第二次预览和 Result 中的格式。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 两次都能显示 160 × 96 的同一张测试图。'}</Text>
          <Text style={styles.text}>{'• 两次返回的数据格式分别是 PNG 和 JPEG。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取 PNG 或 JPEG">
        <ActionButton
          label="读取 PNG"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="读取 JPEG"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => read('jpeg'))}
        />
        {image && (
          <Image style={{ height: 130 }} contentFit="contain" source={{ uri: image.data }} />
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
