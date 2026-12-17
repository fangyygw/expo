import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, RecordedVideo } from '../cameraCases';

import { useRecordingCase } from '../useRecordingCase';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '录像结果应返回非空视频文件，页面可以试播。 必须手动停止才通过，自动超时结束会提示重试。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const video = useRecordingCase(camera, ready);
  async function verify() {
    return video.record('stop');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用测试真机，允许相机权限。对准测试场景，无需拍摄个人资料。 此用例使用静音录像。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 申请相机权限，点击「打开预览」并等待就绪。'}</Text>
          <Text style={styles.text}>{'2. 点击「开始录制」。'}</Text>
          <Text style={styles.text}>{'3. 录像稳定后点击「停止录制」，等返回文件再播放。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 录像结果应返回非空视频文件，页面可以试播。'}</Text>
          <Text style={styles.text}>{'• 必须手动停止才通过，自动超时结束会提示重试。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'手动停止录像'}>
        <TestCamera
          camera={camera}
          permission={permission}
          request={request}
          visible={visible}
          setVisible={setVisible}
          ready={ready}
          setReady={setReady}
          options={{ mode: 'video', mute: true }}
          busy={state.phase === 'running'}
        />
        <ActionButton
          label={'开始录制'}
          disabled={state.phase === 'running' || !ready}
          onPress={() => void run(verify)}
        />
        <ActionButton label="停止录制" disabled={!video.canControl} onPress={video.stop} />

        {video.uri && <RecordedVideo key={video.uri} uri={video.uri} />}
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
