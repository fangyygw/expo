import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import {
  TestCamera,
  requirePreview,
  PhotoPreview,
  inspectImage,
  useCameraOutput,
} from '../cameraCases';
import { Platform } from 'react-native';

import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '普通模式生成非空的本地照片和可加载预览。 支持引用的平台返回 nativeRefType=image 及正数宽高，引用使用后会释放。';

const isCameraUnavailable = (error: unknown) =>
  /simulator|camera.*unavailable/i.test(error instanceof Error ? error.message : String(error));

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [uri, show] = useCameraOutput();
  const [photoState, setPhotoState] = useState<{
    phase: 'idle' | 'waiting' | 'ready';
    error?: string;
  }>({ phase: 'idle' });
  async function verify() {
    setPhotoState({ phase: 'waiting' });
    show(undefined);
    let photo;
    try {
      photo = inspectImage(
        await requirePreview(camera, ready).takePictureAsync({ quality: 0.85 })
      );
    } catch (error) {
      if (isCameraUnavailable(error)) {
        throw new CaseConditionError('当前模拟器或设备无可用相机（camera unavailable）。');
      }
      throw error;
    }
    show(photo.uri);
    return `普通照片：${photo.width} × ${photo.height}`;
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
            {'2. 点击「拍摄普通照片」，等待缓存照片预览，核对 Result 的宽高。'}
          </Text>
          <Text style={styles.text}>
            {'3. 预览仍就绪时，点击「拍摄照片引用」，核对 nativeRefType 和宽高；用例随后释放引用。'}
          </Text>
          <Text style={styles.text}>{'4. 需要检查引用导出时，再进入「保存照片引用」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 普通模式生成非空的本地照片和可加载预览。'}</Text>
          <Text style={styles.text}>
            {'• 支持引用的平台返回 nativeRefType=image 及正数宽高，引用使用后会释放。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'拍摄照片和照片引用'}>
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
          label={'拍摄普通照片'}
          disabled={state.phase === 'running' || !ready}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="拍摄照片引用"
          disabled={!ready || state.phase === 'running'}
          onPress={() =>
            void run(async () => {
              setPhotoState({ phase: 'idle' });
              show(undefined);
              if (!['android', 'ios', 'harmony'].includes(String(Platform.OS)))
                throw new CaseConditionError('此平台未提供照片引用拍摄路径。');
              let photo;
              try {
                photo = await requirePreview(camera, ready).takePictureAsync({
                  pictureRef: true,
                });
              } catch (error) {
                if (isCameraUnavailable(error)) {
                  throw new CaseConditionError('当前模拟器或设备无可用相机（camera unavailable）。');
                }
                throw error;
              }
              if (!photo) throw new Error('未返回照片引用。');
              try {
                if (photo.nativeRefType !== 'image' || !(photo.width > 0 && photo.height > 0))
                  throw new Error('照片引用类型或宽高异常。');
                return `照片引用：${photo.nativeRefType}，${photo.width} × ${photo.height}`;
              } finally {
                photo.release();
              }
            })
          }
        />
        {uri && (
          <PhotoPreview
            uri={uri}
            onLoad={() => setPhotoState({ phase: 'ready' })}
            onError={(error) => setPhotoState({ phase: 'ready', error })}
          />
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            state.phase === 'success' && photoState.phase === 'waiting'
              ? { phase: 'running', output: '等待照片预览加载。' }
              : state.phase === 'success' && photoState.error
                ? { phase: 'error', output: photoState.error }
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
