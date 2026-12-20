import { GLLoggingOption, GLView, getWorkletContext } from 'expo-gl';
import { useCaseResult } from '../../registry';
import { ActionButton } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import { assertCondition, assertHarmonyGL, getGLNativeModule } from '../helpers';

export default function GLModuleExportsCase() {
  const spec = glCases['F-01-001'];
  const { state, run } = useCaseResult();

  function execute() {
    void run(() => {
      assertHarmonyGL();
      const nativeModule = getGLNativeModule();
      assertCondition(nativeModule !== null, '未检测到 ExpoGL 原生模块。');

      const jsExports = [
        ['GLView', GLView],
        ['GLView.createContextAsync', GLView.createContextAsync],
        ['GLView.destroyContextAsync', GLView.destroyContextAsync],
        ['GLView.takeSnapshotAsync', GLView.takeSnapshotAsync],
        ['GLView.getWorkletContext', GLView.getWorkletContext],
        ['GLView.prototype.takeSnapshotAsync', GLView.prototype.takeSnapshotAsync],
        ['GLView.prototype.createCameraTextureAsync', GLView.prototype.createCameraTextureAsync],
        ['GLView.prototype.destroyObjectAsync', GLView.prototype.destroyObjectAsync],
        ['getWorkletContext', getWorkletContext],
      ] as const;

      for (const [name, value] of jsExports) {
        assertCondition(typeof value === 'function', `JS 导出 ${name} 不是函数。`);
      }

      assertCondition(Boolean(GLView.NativeView), 'GLView.NativeView 缺失。');
      assertCondition(
        GLLoggingOption.DISABLED === 0 && GLLoggingOption.ALL === 15,
        'GLLoggingOption 枚举值与规范不符。'
      );

      const nativeExports = [
        ['createContextAsync', nativeModule.createContextAsync],
        ['destroyContextAsync', nativeModule.destroyContextAsync],
        ['takeSnapshotAsync', nativeModule.takeSnapshotAsync],
        ['destroyObjectAsync', nativeModule.destroyObjectAsync],
        ['createCameraTextureAsync', nativeModule.createCameraTextureAsync],
      ] as const;

      for (const [name, fn] of nativeExports) {
        assertCondition(typeof fn === 'function', `原生导出 ExpoGL.${name} 不是函数。`);
      }

      return `JS 导出 ${jsExports.length} 项 + NativeView + GLLoggingOption、原生异步方法 ${nativeExports.length} 项全部就绪。`;
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state}>
      <ActionButton label={spec.action} onPress={execute} disabled={state.phase === 'running'} />
    </GLCaseLayout>
  );
}
