import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '结果是镜头标识数组。 鸿蒙可提供后端识别到的镜头标识，实际数量以设备为准。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  async function verify() {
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
            {'使用测试真机，允许相机权限。对准测试场景，无需拍摄个人资料。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 如果未授权，点击「申请相机权限」。点「打开预览」并等状态变为「已就绪」。'}
          </Text>
          <Text style={styles.text}>{'2. 点击「读取镜头列表」，记录当前设备返回的镜头标识。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 结果是镜头标识数组。'}</Text>
          <Text style={styles.text}>
            {'• 鸿蒙可提供后端识别到的镜头标识，实际数量以设备为准。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取可用镜头'}>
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
          label={'读取镜头列表'}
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
