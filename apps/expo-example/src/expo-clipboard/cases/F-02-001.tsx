import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Image } from 'expo-image';
import { sampleImage } from '../clipboardCases';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '回读为 PNG，宽高和样本一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [image, setImage] = useState<Clipboard.ClipboardImage>();
  async function verify() {
    setImage(undefined);
    await Clipboard.setImageAsync(await sampleImage());
    const result = await Clipboard.getImageAsync({ format: 'png' });
    if (!result) {
      const hasImage = await Clipboard.hasImageAsync();
      if (hasImage) {
        throw new CaseConditionError(
          `图片写入剪贴板成功（hasImageAsync=true），但当前运行包未获系统剪贴板读取授权返回 null（${Platform.OS}：HarmonyOS API 12+ 读取剪贴板需申请 system_basic 级别的 ohos.permission.READ_PASTEBOARD；iOS 16+ 需允许粘贴权限）。`
        );
      }
      throw new Error(`写入完成后读取图片返回 null（hasImageAsync=${hasImage}）。`);
    }
    const width = result.size?.width;
    const height = result.size?.height;
    const format = result.data?.match(/^data:(image\/[\w.+-]+);base64,/)?.[1];
    if (width !== 160 || height !== 96 || format !== 'image/png') {
      throw new Error(
        `回读：${width ?? '无宽度'} × ${height ?? '无高度'}，${format ?? '无有效图片格式'}。预期：160 × 96，image/png。`
      );
    }
    setImage(result);
    return '160 × 96 · PNG';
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
            {'1. 点击「写入内置测试图片」，等待程序写入剪贴板并以 PNG 格式回读。'}
          </Text>
          <Text style={styles.text}>{'2. 查看下方图案以及 Result 中的尺寸和格式。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 图案是左蓝右橙、中间有白圆的内置样本。'}</Text>
          <Text style={styles.text}>{'• Result 显示 160 × 96 和 PNG。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="复制内置 PNG">
        <ActionButton
          label="写入内置测试图片"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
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
