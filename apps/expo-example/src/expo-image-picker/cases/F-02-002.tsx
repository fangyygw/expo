import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AssetPreview, describePickerResult, usePickerPreview } from '../pickerChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '成功时显示资源 URI、尺寸和预览，取消后清除旧结果。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { result, show, observe, previewState } = usePickerPreview();
  async function pick(multiple: boolean, withMeta = false, video = false) {
    show(undefined);
    const next = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: [video ? 'videos' : 'images'],
      allowsMultipleSelection: multiple,
      allowsEditing: !multiple && !withMeta && !video,
      ...(withMeta ? { quality: 0.5, base64: true, exif: true } : {}),
    });
    const summary = describePickerResult(next);
    show(next);
    if (!multiple && !next.canceled && next.assets.length !== 1)
      throw new Error(video ? '单选视频只应返回一个资源。' : '单选只应返回一张图片。');
    if (multiple && !next.canceled && next.assets.length < 2)
      throw new CaseConditionError('请至少选两张图片完成多选验证。');
    if (video && !next.canceled && next.assets[0]?.type !== 'video') {
      throw new Error(`选择视频后 type 应为 video，实际为 ${String(next.assets[0]?.type)}。`);
    }
    if (withMeta && !next.canceled && !next.assets[0]?.base64?.length) {
      throw new Error('启用 quality/base64 后未返回 Base64 数据。');
    }
    return summary;
  }
  async function verify() {
    return await pick(false);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在相册中准备两张测试图片。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「单选图片」，选一张测试图片并确认；如出现编辑界面，可裁剪后保存。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「多选图片」，至少选两张，再核对返回数量和逐张预览。'}
          </Text>
          <Text style={styles.text}>{'3. 重新打开任一选择器并取消。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 单选只返回一张，多选至少返回两张；每张都有可用 URI 和正数宽高。'}
          </Text>
          <Text style={styles.text}>
            {'• 确认选择后可预览，取消时显示 canceled=true、assets=null。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开相册选择图片">
        <ActionButton
          label="单选图片"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="多选图片"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => pick(true))}
        />
        <ActionButton
          label="压缩并读取 Base64 / EXIF"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => pick(false, true))}
        />
        <ActionButton
          label="选择视频"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => pick(false, false, true))}
        />
        {result && !result.canceled && <AssetPreview assets={result.assets} onPreview={observe} />}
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
