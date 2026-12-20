import { LivePhotoView } from 'expo-live-photo';
import { Platform } from 'react-native';
import { LivePhotoCase } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { assertCondition, getLivePhotoNativeModule } from '../helpers';

export function execute() {
  const nativeModule = getLivePhotoNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoLivePhoto 原生模块。');
  assertCondition(typeof LivePhotoView === 'function', 'JS 导出 LivePhotoView 不是函数组件。');
  assertCondition(
    typeof LivePhotoView.isAvailable === 'function',
    'JS 静态方法 LivePhotoView.isAvailable 不是函数。'
  );

  const jsAvailable = LivePhotoView.isAvailable();
  assertCondition(typeof jsAvailable === 'boolean', `JS LivePhotoView.isAvailable() 返回非布尔值：${String(jsAvailable)}`);

  if (String(Platform.OS) === 'harmony') {
    assertCondition(
      typeof nativeModule.isAvailable === 'function',
      '原生导出 ExpoLivePhoto.isAvailable 不是函数。'
    );
    const nativeAvailable = nativeModule.isAvailable();
    assertCondition(typeof nativeAvailable === 'boolean', `原生 isAvailable() 返回非布尔值：${String(nativeAvailable)}`);
    assertCondition(
      nativeAvailable === jsAvailable,
      `原生 isAvailable()=${String(nativeAvailable)} 与 JS LivePhotoView.isAvailable()=${String(jsAvailable)} 不一致。`
    );
  } else if (Platform.OS === 'ios') {
    assertCondition(
      jsAvailable === true,
      `预期 iOS 上 LivePhotoView.isAvailable() 为 true，实际为 ${String(jsAvailable)}。`
    );
  }

  return `ExpoLivePhoto 原生模块与 LivePhotoView 导出正常；isAvailable()=${String(jsAvailable)}`;
}

export default function LivePhotoModuleExportCase() {
  return <LivePhotoCase spec={livePhotoCases['F-01-001']} execute={execute} />;
}
