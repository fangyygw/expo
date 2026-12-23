import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '返回相机支持的分辨率（宽×高）或 iOS 系统预设（Photo / High / Medium / Low）列表，且不为空。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  async function verify() {
    const sizes = await requirePreview(camera, ready).getAvailablePictureSizesAsync();
    if (!sizes.length) throw new Error('预览就绪后仍没有照片尺寸。');
    if (sizes.some((size) => !/^(\d+\s*[x×]\s*\d+|Photo|High|Medium|Low)$/i.test(size)))
      throw new Error('照片尺寸或预设标识格式无效：' + sizes.join('、'));
    return sizes.join('、');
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
          <Text style={styles.text}>{'2. 点击「读取照片尺寸」，查看 Result 的尺寸列表。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 返回相机支持的分辨率（宽×高）或 iOS 系统预设（Photo / High / Medium / Low）列表。'}
          </Text>
          <Text style={styles.text}>{'• 预览就绪后列表不应为空。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'查看可用照片尺寸'}>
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
          label={'读取照片尺寸'}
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
