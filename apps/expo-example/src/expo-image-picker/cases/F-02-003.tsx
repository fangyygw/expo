import * as ImagePicker from 'expo-image-picker';
import { AssetPreview, describePickerResult, usePickerPreview } from '../pickerChecks';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '无待恢复任务时返回 null；Android 有任务时返回结果或错误对象。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { result, show, observe, previewState } = usePickerPreview();
  async function verify() {
    show(undefined);
    const pending = await ImagePicker.getPendingResultAsync();
    if (Platform.OS !== 'android') {
      if (pending !== null) {
        throw new Error('非 Android 平台 getPendingResultAsync() 应返回 null。');
      }
      const platformName =
        String(Platform.OS) === 'ios'
          ? 'iOS'
          : String(Platform.OS) === 'harmony'
            ? 'HarmonyOS'
            : String(Platform.OS);
      throw new CaseConditionError(
        `getPendingResultAsync() 为 Android 平台特有 API（用于 Activity 被系统回收后恢复选择结果），${platformName} 固定返回 null，不适用。`
      );
    }
    if (pending === null) {
      return '当前没有待恢复结果（null）。';
    }
    if ('code' in pending) return '待恢复任务返回错误码：' + pending.code;
    const summary = describePickerResult(pending);
    show(pending);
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
          <Text style={styles.text}>
            {'1. 在没有待恢复任务时点击「读取待恢复结果」，查看实际状态。'}
          </Text>
          <Text style={styles.text}>
            {
              '2. 在 Android 专用测试环境复测时，打开系统的“不保留活动”，选择图片触发 Activity 重建后再点本按钮。'
            }
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 没有待恢复任务时返回 null。'}</Text>
          <Text style={styles.text}>
            {
              '• Android 有待恢复任务时显示资源或错误码，无任务时返回 null；iOS / HarmonyOS 固定返回 null，页面显示「条件不满足」。'
            }
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取待恢复的选择结果">
        <ActionButton
          label="读取待恢复结果"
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
