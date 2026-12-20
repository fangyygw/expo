import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import {
  TestCamera,
  requirePreview,
  PhotoPreview,
  inspectImage,
  removeCameraOutput,
  useCameraOutput,
} from '../cameraCases';
import { Platform } from 'react-native';

import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '导出文件非空，宽高与照片引用一致。 启用 base64 后应返回图片数据，预览加载完成才通过。';

const isCameraUnavailable = (error: unknown) =>
  /simulator|camera.*unavailable/i.test(error instanceof Error ? error.message : String(error));

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [uri, show] = useCameraOutput();
  const [imageState, setImageState] = useState<{ waiting: boolean; error?: string }>({
    waiting: false,
  });
  async function verify() {
    if (!['android', 'ios', 'harmony'].includes(String(Platform.OS)))
      throw new CaseConditionError('此平台未提供照片引用拍摄路径。');
    show(undefined);
    setImageState({ waiting: true });
    let reference;
    try {
      reference = await requirePreview(camera, ready).takePictureAsync({ pictureRef: true });
    } catch (error) {
      if (isCameraUnavailable(error)) {
        throw new CaseConditionError('当前模拟器或设备无可用相机（camera unavailable）。');
      }
      throw error;
    }
    if (!reference) throw new Error('未返回照片引用。');
    try {
      const image = inspectImage(await reference.savePictureAsync({ quality: 0.8, base64: true }));
      if (!image.base64 || image.width !== reference.width || image.height !== reference.height) {
        removeCameraOutput(image.uri);
        throw new Error('保存结果与照片引用尺寸不一致，或 Base64 为空。');
      }
      show(image.uri);
      return `${image.width} × ${image.height}，Base64 长度 ${image.base64.length}`;
    } finally {
      reference.release();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用 Android、iOS 或鸿蒙真机，并允许相机权限。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 授权后点「打开预览」，等待「已就绪」。'}</Text>
          <Text style={styles.text}>
            {'2. 点「拍摄并保存引用」，用例先捕获照片引用，再调用 savePictureAsync 导出文件。'}
          </Text>
          <Text style={styles.text}>{'3. 对照预览，以及 Result 里的尺寸和 Base64 长度。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 导出文件非空，宽高与照片引用一致。'}</Text>
          <Text style={styles.text}>{'• 启用 base64 后应返回图片数据，预览加载完成才通过。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'保存照片引用'}>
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
          label={'拍摄并保存引用'}
          disabled={state.phase === 'running' || !ready}
          onPress={() => void run(verify)}
        />
        {uri && (
          <PhotoPreview
            uri={uri}
            onLoad={() => setImageState({ waiting: false })}
            onError={(error) => setImageState({ waiting: false, error })}
          />
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            state.phase === 'success' && imageState.waiting
              ? { phase: 'running', output: '等待导出的图片加载。' }
              : state.phase === 'success' && imageState.error
                ? { phase: 'error', output: imageState.error }
                : state
          }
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
