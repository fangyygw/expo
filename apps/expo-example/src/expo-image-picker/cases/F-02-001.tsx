import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AssetPreview, describePickerResult, usePickerPreview } from '../pickerChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '选中时显示照片及有效宽高，取消时返回空资源。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { result, show, observe, previewState } = usePickerPreview();
  async function capture(
    withMeta: boolean,
    cameraType: ImagePicker.CameraType = ImagePicker.CameraType.back,
    recordVideo = false
  ) {
    show(undefined);
    let permission: ImagePicker.CameraPermissionResponse;
    try {
      permission = await ImagePicker.getCameraPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await ImagePicker.requestCameraPermissionsAsync();
      }
    } catch (error) {
      throw new Error(`检查或申请相机权限失败：${String(error)}`);
    }
    if (!permission.granted) throw new CaseConditionError('相机未获授权。');
    let next: ImagePicker.ImagePickerResult;
    try {
      next = await ImagePicker.launchCameraAsync({
        mediaTypes: [recordVideo ? 'videos' : 'images'],
        cameraType,
        ...(recordVideo ? { videoMaxDuration: 10 } : {}),
        ...(withMeta ? { quality: 0.7, base64: true, exif: true } : {}),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (/simulator/i.test(message)) {
        throw new CaseConditionError('当前 iOS 模拟器无可用相机，请在真机上测试。');
      }
      if (/MissingActivityToHandleIntent|No camera|camera.*unavailable|ERR_NO_CAMERA/i.test(message)) {
        throw new CaseConditionError(`当前设备无可用相机应用：${message}`);
      }
      throw new Error(`调用系统相机失败（已获权限）：${message}`);
    }
    const summary = describePickerResult(next);
    show(next);
    if (recordVideo && !next.canceled && next.assets[0]?.type !== 'video') {
      throw new Error(`录制视频后 type 应为 video，实际为 ${String(next.assets[0]?.type)}。`);
    }
    if (withMeta && !next.canceled) {
      const asset = next.assets[0];
      if (!asset?.base64?.length) {
        throw new Error('启用 base64 后未返回 Base64 数据。');
      }
    }
    return summary;
  }

  async function verify() {
    return await capture(false);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「打开相机」，首次使用时按需授予相机权限。'}</Text>
          <Text style={styles.text}>{'2. 拍一张测试照片并确认，检查预览、尺寸和 URI。'}</Text>
          <Text style={styles.text}>{'3. 可选测试「拍照并读取 Base64 / EXIF」「前置镜头拍照」「录制视频（最长 10 秒）」。'}</Text>
          <Text style={styles.text}>{'4. 再次点击「打开相机」，这次直接取消。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 成功拍摄照片后显示一张可预览照片，宽高大于 0，URI 非空；录制视频返回 type=video、有效宽高与时长。'}
          </Text>
          <Text style={styles.text}>
            {'• 取消后 Result 显示 canceled=true、assets=null，之前的预览清空。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开相机拍摄图片">
        <ActionButton
          label="打开相机"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="拍照并读取 Base64 / EXIF"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => capture(true))}
        />
        <ActionButton
          label="前置镜头拍照"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => capture(false, ImagePicker.CameraType.front))}
        />
        <ActionButton
          label="录制视频（最长 10 秒）"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => capture(false, ImagePicker.CameraType.back, true))}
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
