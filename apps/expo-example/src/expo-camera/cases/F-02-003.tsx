import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '独立扫描器和录像暂停支持分别返回布尔值。 能力标记不代表相应系统操作已通过真机点测。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  async function verify() {
    const { isModernBarcodeScannerAvailable, toggleRecordingAsyncAvailable } = requirePreview(
      camera,
      ready
    ).getSupportedFeatures();
    if (
      typeof isModernBarcodeScannerAvailable !== 'boolean' ||
      typeof toggleRecordingAsyncAvailable !== 'boolean'
    )
      throw new Error('相机功能标记不是布尔值。');
    return `扫描器：${isModernBarcodeScannerAvailable}；录像暂停/继续：${toggleRecordingAsyncAvailable}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用测试真机，允许相机权限。对准测试场景，无需拍摄个人资料。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 如果未授权，点击「申请相机权限」。点「打开预览」并等状态变为「已就绪」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「查询支持的功能」，比较 Result 的两项布尔标记。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 独立扫描器和录像暂停支持分别返回布尔值。'}</Text>
          <Text style={styles.text}>{'• 能力标记不代表相应系统操作已通过真机点测。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取相机功能标记'}>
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
        <ActionButton
          label={'查询支持的功能'}
          disabled={state.phase === 'running' || !ready}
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
