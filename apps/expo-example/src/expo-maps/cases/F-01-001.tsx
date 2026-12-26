import * as ExpoMaps from 'expo-maps';
import { Platform } from 'react-native';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import { assertCondition, getHarmonyMaps, getMapsNativeModule } from '../helpers';

export function execute() {
  const nativeModule = getMapsNativeModule();
  assertCondition(nativeModule !== null, '未检测到 ExpoMaps 原生模块。');
  if (typeof nativeModule.getPermissionsAsync !== 'function' && String(Platform.OS) === 'harmony') {
    throw new Error('原生导出 ExpoMaps.getPermissionsAsync 不是函数。');
  }
  if (typeof nativeModule.requestPermissionsAsync !== 'function' && String(Platform.OS) === 'harmony') {
    throw new Error('原生导出 ExpoMaps.requestPermissionsAsync 不是函数。');
  }

  assertCondition(typeof ExpoMaps.getPermissionsAsync === 'function', 'JS 导出 getPermissionsAsync 不是函数。');
  assertCondition(typeof ExpoMaps.requestPermissionsAsync === 'function', 'JS 导出 requestPermissionsAsync 不是函数。');
  assertCondition(typeof ExpoMaps.useLocationPermissions === 'function', 'JS 导出 useLocationPermissions 不是函数。');

  assertCondition(ExpoMaps.GoogleMaps !== undefined, 'JS 未导出 GoogleMaps 命名空间。');
  assertCondition(ExpoMaps.GoogleMaps.View !== undefined, 'GoogleMaps.View 未导出。');
  assertCondition(typeof ExpoMaps.GoogleMaps.StreetView === 'function', 'GoogleMaps.StreetView 不是函数。');
  assertCondition(ExpoMaps.GoogleMaps.MapType.NORMAL === 'NORMAL', 'GoogleMaps.MapType 枚举异常。');

  assertCondition(ExpoMaps.AppleMaps !== undefined, 'JS 未导出 AppleMaps 命名空间。');
  assertCondition(ExpoMaps.AppleMaps.View !== undefined, 'AppleMaps.View 未导出。');
  assertCondition(ExpoMaps.AppleMaps.MapType.STANDARD === 'STANDARD', 'AppleMaps.MapType 枚举异常。');

  if (String(Platform.OS) === 'harmony') {
    const HarmonyMaps = getHarmonyMaps();
    assertCondition(HarmonyMaps !== null, 'HarmonyOS 伴生命名空间 HarmonyMaps 未导出。');
    assertCondition(HarmonyMaps.View !== undefined, 'HarmonyMaps.View 未导出。');
    assertCondition(HarmonyMaps.MapType.STANDARD === 'STANDARD', 'HarmonyMaps.MapType.STANDARD 异常。');
    assertCondition(HarmonyMaps.MapType.NONE === 'NONE', 'HarmonyMaps.MapType.NONE 异常。');
    assertCondition(HarmonyMaps.MapColorScheme.FOLLOW_SYSTEM === 'FOLLOW_SYSTEM', 'HarmonyMaps.MapColorScheme 异常。');
    return 'ExpoMaps 原生模块、权限接口及 GoogleMaps / AppleMaps / HarmonyMaps 全部导出校验通过';
  }

  return `ExpoMaps 原生模块（${Platform.OS}）、权限接口及 GoogleMaps / AppleMaps 全部导出校验通过`;
}

export default function MapsModuleExportCase() {
  return <MapsCase spec={mapsCases['F-01-001']} execute={execute} />;
}
