import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, RecordedVideo } from '../cameraCases';

import { useRecordingCase } from '../useRecordingCase';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  '录像结果应返回非空视频文件，页面可以试播。 设备必须报告支持暂停/继续，且两次切换完成才通过。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const video = useRecordingCase(camera, ready);
  const controls = useCaseResult();
  async function verify() {
    return video.record('toggle');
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
          <Text style={styles.text}>
            {'3. 录像稳定后点击「切换暂停 / 继续」两次，核对已完成 2 次切换。'}
          </Text>
          <Text style={styles.text}>{'4. 点击「停止录制」，打开结果视频试播。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 录像结果应返回非空视频文件，页面可以试播。'}</Text>
          <Text style={styles.text}>{'• 设备必须报告支持暂停/继续，且两次切换完成才通过。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'暂停并继续录像'}>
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
        <ActionButton
          label="停止录制"
          disabled={!video.canControl || controls.state.phase === 'running'}
          onPress={video.stop}
        />
        <ActionButton
          label="切换暂停 / 继续"
          disabled={!video.canControl || controls.state.phase === 'running'}
          onPress={() =>
            void controls.run(async () => {
              await video.toggle();
              return '已提交切换。';
            })
          }
        />
        <DataRow label="完成切换次数" value={video.toggles} />
        {controls.state.phase === 'error' && (
          <DataRow label="切换失败" value={controls.state.output ?? '未知错误'} />
        )}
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
