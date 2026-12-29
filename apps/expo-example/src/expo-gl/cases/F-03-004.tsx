import { Camera, CameraView } from 'expo-camera';
import { GLView } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { Platform, Text } from 'react-native';
import { CaseConditionError, useCaseResult } from '../../registry';
import { ActionButton, Note } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import { assertHarmonyGL } from '../helpers';

export default function CameraTextureCase() {
  const { state, run } = useCaseResult();
  const camera = useRef<CameraView>(null);
  const view = useRef<GLView>(null);
  const [preview, setPreview] = useState(false);
  const [ready, setReady] = useState(false);
  const [surface, setSurface] = useState(false);
  const [error, setError] = useState('');
  const stop = () => {
    setPreview(false);
    setReady(false);
  };
  useEffect(() => {
    if (!preview) return;
    const timeout = setTimeout(stop, 30000);
    return () => clearTimeout(timeout);
  }, [preview]);

  async function start() {
    setError('');
    try {
      const permission = await Camera.requestCameraPermissionsAsync();
      if (!permission.granted) {
        void run(() => {
          throw new CaseConditionError('未授予相机权限，无法在当前环境下读取实时预览纹理。');
        });
        setError('需要相机权限才能读取预览');
        return;
      }
      setPreview(true);
    } catch (e) {
      setError(String(e));
    }
  }
  function verify() {
    void run(async () => {
      assertHarmonyGL();
      if (Platform.OS === 'android') {
        throw new CaseConditionError('当前示例的相机预览帧上传通道仅在 HarmonyOS / iOS 上实现。');
      }
      const target = view.current;
      if (!target || !camera.current) throw new Error('等待相机和 GL 视图就绪');
      try {
        const texture = await target.createCameraTextureAsync(camera.current);
        if (!('id' in texture) || typeof texture.id !== 'number') {
          throw new Error('相机纹理没有可释放的 GL 对象 ID');
        }
        let sampleRgba = '';
        try {
          const gl = (
            globalThis as typeof globalThis & {
              __EXGLContexts: Record<string, import('expo-gl').ExpoWebGLRenderingContext>;
            }
          ).__EXGLContexts[String(target.exglCtxId)];
          if (!gl || !gl.isTexture(texture)) throw new Error('未生成有效纹理');
          const fb = gl.createFramebuffer();
          if (!fb) throw new Error('无法创建帧缓冲');
          const old = gl.getParameter(gl.FRAMEBUFFER_BINDING);
          try {
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
            gl.framebufferTexture2D(
              gl.FRAMEBUFFER,
              gl.COLOR_ATTACHMENT0,
              gl.TEXTURE_2D,
              texture,
              0
            );
            if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
              throw new Error('相机帧缓冲不完整');
            const pixel = new Uint8Array(4);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            if (gl.getError() !== gl.NO_ERROR || pixel[3] !== 255)
              throw new Error(`预览纹理像素回读失败（rgba=${pixel.join(',')}）`);
            sampleRgba = pixel.join(',');
          } finally {
            gl.bindFramebuffer(gl.FRAMEBUFFER, old);
            gl.deleteFramebuffer(fb);
          }
        } finally {
          if (!(await target.destroyObjectAsync({id:texture.id}))) throw new Error('纹理释放失败');
        }
        return `相机预览已写入 GL 纹理 #${texture.id}，帧缓冲完整，回读 rgba(${sampleRgba})，纹理释放返回 true。`;
      } finally {
        stop();
      }
    });
  }
  return (
    <GLCaseLayout spec={glCases['F-03-004']} state={state}>
      <Note>预览将在测试结束或 30 秒后关闭。不会拍照、录像或保存画面。</Note>
      <GLView ref={view} style={{ height: 48 }} onContextCreate={() => setSurface(true)} />
      {preview && (
        <CameraView
          ref={camera}
          style={{ height: 160 }}
          onCameraReady={() => setReady(true)}
          onMountError={(event) => {
            setError(event.message);
            stop();
          }}
        />
      )}
      {!!error && <Text>{error}</Text>}
      <ActionButton
        label={preview ? '关闭预览' : '开启相机预览'}
        onPress={preview ? stop : start}
      />
      <ActionButton
        label="检查并释放纹理"
        disabled={!ready || !surface || state.phase === 'running'}
        onPress={verify}
      />
    </GLCaseLayout>
  );
}
