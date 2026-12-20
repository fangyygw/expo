import { GLLoggingOption, GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useCaseResult } from '../../registry';
import { ActionButton, Note } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import {
  assertCondition,
  assertHarmonyGL,
  deleteFileQuietly,
  isRgbaClose,
  readPixelAt,
} from '../helpers';

const FBO_SIZE = 64;
const TARGET_RGBA: readonly [number, number, number, number] = [51, 179, 102, 255];

export default function GLHeadlessContextCase() {
  const spec = glCases['F-03-001'];
  const { state, run } = useCaseResult();

  function execute() {
    void run(async () => {
      assertHarmonyGL();
      let gl: ExpoWebGLRenderingContext | null = null;
      let destroyed = false;
      let snapshotUri: string | null = null;

      try {
        gl = await GLView.createContextAsync();
        const ctxId = gl.contextId;
        assertCondition(typeof ctxId === 'number' && ctxId > 0, `无头上下文 contextId 无效：${String(ctxId)}`);
        assertCondition(typeof gl.flushEXP === 'function', '缺少 gl.flushEXP 方法。');
        assertCondition(typeof gl.__expoSetLogging === 'function', '缺少 gl.__expoSetLogging 方法。');
        gl.__expoSetLogging(GLLoggingOption.DISABLED);

        const texture = gl.createTexture();
        const framebuffer = gl.createFramebuffer();
        const loadedTexture = gl.createTexture();
        const loadedFramebuffer = gl.createFramebuffer();
        assertCondition(
          texture !== null && framebuffer !== null && loadedTexture !== null && loadedFramebuffer !== null,
          '离屏 FBO 或纹理对象创建失败。'
        );

        let reloadedPixel: [number, number, number, number] = [0, 0, 0, 0];
        try {
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            FBO_SIZE,
            FBO_SIZE,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            null
          );

          gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
          gl.framebufferTexture2D(
            gl.FRAMEBUFFER,
            gl.COLOR_ATTACHMENT0,
            gl.TEXTURE_2D,
            texture,
            0
          );

          const fbStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
          assertCondition(
            fbStatus === gl.FRAMEBUFFER_COMPLETE,
            `离屏帧缓冲未就绪：status=0x${fbStatus.toString(16)}。`
          );

          gl.viewport(0, 0, FBO_SIZE, FBO_SIZE);
          gl.clearColor(TARGET_RGBA[0] / 255, TARGET_RGBA[1] / 255, TARGET_RGBA[2] / 255, 1);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.flushEXP();

          const pixel = readPixelAt(gl, FBO_SIZE / 2, FBO_SIZE / 2);
          const glError = gl.getError();
          assertCondition(glError === gl.NO_ERROR, `离屏渲染后 gl.getError()=${glError}。`);
          assertCondition(
            isRgbaClose(pixel, TARGET_RGBA, 2),
            `离屏 FBO 回读 rgba(${pixel.join(',')}) 与预期 rgba(${TARGET_RGBA.join(',')}) 不一致。`
          );

          // 静态 takeSnapshotAsync + texImage2D(localUri) 回环验证
          const shot = await GLView.takeSnapshotAsync(gl, {
            framebuffer,
            rect: { x: 0, y: 0, width: FBO_SIZE, height: FBO_SIZE },
            format: 'png',
          });
          snapshotUri = shot.localUri;
          assertCondition(
            shot.width === FBO_SIZE && shot.height === FBO_SIZE && shot.localUri.startsWith('file://'),
            `离屏快照返回值异常：${shot.width}×${shot.height}, uri=${String(shot.localUri)}`
          );

          gl.bindTexture(gl.TEXTURE_2D, loadedTexture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            shot as unknown as TexImageSource
          );
          gl.bindFramebuffer(gl.FRAMEBUFFER, loadedFramebuffer);
          gl.framebufferTexture2D(
            gl.FRAMEBUFFER,
            gl.COLOR_ATTACHMENT0,
            gl.TEXTURE_2D,
            loadedTexture,
            0
          );
          assertCondition(
            gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE,
            'texImage2D(localUri) 载入后的纹理帧缓冲不完整。'
          );
          reloadedPixel = readPixelAt(gl, FBO_SIZE / 2, FBO_SIZE / 2);
          assertCondition(
            gl.getError() === gl.NO_ERROR && isRgbaClose(reloadedPixel, TARGET_RGBA, 3),
            `texImage2D(localUri) 回读 rgba(${reloadedPixel.join(',')}) 与预期 rgba(${TARGET_RGBA.join(',')}) 不一致。`
          );

          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.bindTexture(gl.TEXTURE_2D, null);
        } finally {
          gl.deleteFramebuffer(loadedFramebuffer);
          gl.deleteTexture(loadedTexture);
          gl.deleteFramebuffer(framebuffer);
          gl.deleteTexture(texture);
          deleteFileQuietly(snapshotUri);
          snapshotUri = null;
        }

        const firstDestroy = await GLView.destroyContextAsync(gl);
        destroyed = true;
        assertCondition(firstDestroy === true, `首次 destroyContextAsync(#${ctxId}) 预期 true，实际 ${String(firstDestroy)}。`);

        const secondDestroy = await GLView.destroyContextAsync(ctxId);
        assertCondition(secondDestroy === false, `重复 destroyContextAsync(#${ctxId}) 预期 false，实际 ${String(secondDestroy)}。`);

        const unknownDestroy = await GLView.destroyContextAsync(999999);
        assertCondition(unknownDestroy === false, `不存在 ID 销毁预期 false，实际 ${String(unknownDestroy)}。`);

        return `离屏上下文 #${ctxId} 创建成功，${FBO_SIZE}×${FBO_SIZE} FBO 清屏与 texImage2D(localUri) 回读均吻合 rgba(${reloadedPixel.join(',')})，首次销毁=true，重复销毁=false，未知 ID=false。`;
      } finally {
        deleteFileQuietly(snapshotUri);
        if (gl !== null && !destroyed) {
          await GLView.destroyContextAsync(gl).catch(() => false);
        }
      }
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state}>
      <Note>
        无头上下文使用 1×1 pbuffer，不绑定视图表面；离屏渲染需自建 FBO + 纹理目标，并在使用完毕后调用 destroyContextAsync 释放。
      </Note>
      <ActionButton label={spec.action} onPress={execute} disabled={state.phase === 'running'} />
    </GLCaseLayout>
  );
}
