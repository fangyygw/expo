import { useEffect, useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '未成功暂停时恢复按钮不可点击。 恢复后画面随手机移动更新，由测试者确认。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [resumed, setResumed] = useState(false);
  useEffect(() => {
    if (!visible) {
      setPaused(false);
      setResumed(false);
    }
  }, [visible]);
  async function verify() {
    await requirePreview(camera, ready).resumePreview();
    setPaused(false);
    setResumed(true);
    return '已调用恢复预览；请移动手机核对画面是否重新实时更新。';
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
          <Text style={styles.text}>{'2. 点击「先暂停预览」，移动手机确认画面停止更新。'}</Text>
          <Text style={styles.text}>{'3. 点击「恢复预览」，再次移动手机观察实时画面。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 未成功暂停时恢复按钮不可点击。'}</Text>
          <Text style={styles.text}>{'• 恢复后画面随手机移动更新，由测试者确认。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'恢复取景预览'}>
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
          label="先暂停预览"
          disabled={!ready || paused || state.phase === 'running'}
          onPress={() =>
            void run(async () => {
              await requirePreview(camera, ready).pausePreview();
              setPaused(true);
              setResumed(false);
              return '已暂停，请观察画面后继续点击「恢复预览」。';
            })
          }
        />
        <ActionButton
          label={'恢复预览'}
          disabled={state.phase === 'running' || !ready || !paused}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual
          ready={state.phase === 'success' && resumed}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
