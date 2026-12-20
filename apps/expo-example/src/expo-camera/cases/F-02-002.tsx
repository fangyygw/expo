import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'iOS 返回当前摄像头支持的镜头标识数组；HarmonyOS 平台直接显示「条件不满足」。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        'getAvailableLensesAsync 为 iOS 平台特有 API（配合 iOS selectedLens 属性切换物理镜头），HarmonyOS 不适用；如需切换前后摄像头请使用 facing 属性。'
      );
    }
    const lenses = await requirePreview(camera, ready).getAvailableLensesAsync();
    if (!Array.isArray(lenses) || lenses.some((lens) => typeof lens !== 'string' || !lens))
      throw new Error('镜头列表格式错误。');
    return lenses.length ? lenses.join('、') : '设备未报告镜头标识。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'该 API 在 Expo SDK 57 文档中标注为 iOS 平台特有（配合 selectedLens 使用）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在 HarmonyOS 上直接点击「读取镜头列表」，核对 Result 显示「条件不满足」及原因说明。'}
          </Text>
          <Text style={styles.text}>
            {'2. 在 iOS 真机上授予相机权限、打开预览就绪后再点击「读取镜头列表」，核对返回镜头数组。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• HarmonyOS 上明确显示「条件不满足」，不崩溃、不误判 PASS。'}</Text>
          <Text style={styles.text}>{'• iOS 上返回当前摄像头支持的镜头标识数组。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取可用镜头'}>
        {Platform.OS === 'ios' && (
          <TestCamera
            camera={camera}
            permission={permission}
            request={request}
            visible={visible}
            setVisible={setVisible}
            ready={ready}
            setReady={setReady}
            busy={state.phase === 'running'}
          />
        )}
        <ActionButton
          label={'读取镜头列表'}
          disabled={state.phase === 'running' || (Platform.OS === 'ios' && !ready)}
          onPress={() => void run(verify)}
        />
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
