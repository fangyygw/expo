import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AssetPreview, describePickerResult, usePickerPreview } from '../pickerChecks';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '选中时显示照片及有效宽高，取消时返回空资源。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { result, show, observe, previewState } = usePickerPreview();
  async function verify() {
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
        mediaTypes: ['images'],
        cameraType: ImagePicker.CameraType.back,
      });
    } catch (error) {
      throw new Error(`调用系统相机失败（已获权限）：${String(error)}`);
    }
    const summary = describePickerResult(next);
    show(next);
    return summary;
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
          <Text style={styles.text}>{'3. 再次点击「打开相机」，这次直接取消。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 成功拍摄后显示一张可预览照片，宽高大于 0，URI 非空。'}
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
