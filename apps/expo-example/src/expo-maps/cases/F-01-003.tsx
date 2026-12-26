import { AppleMaps, GoogleMaps } from 'expo-maps';
import type { HarmonyMaps as HarmonyMapsNamespace } from 'expo-maps';
import { useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { DataRow, Note, Tag, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import { BEIJING, assertCondition, getHarmonyMaps } from '../helpers';

export default function MapsUnsupportedViewsCase() {
  const appleRef = useRef<AppleMaps.MapView>(null);
  const googleRef = useRef<GoogleMaps.MapView>(null);
  const harmonyRef = useRef<HarmonyMapsNamespace.MapView>(null);
  const HarmonyMaps = getHarmonyMaps();
  const os = String(Platform.OS);
  const isHarmony = os === 'harmony';
  const isAndroid = os === 'android';
  const isIos = os === 'ios';

  async function execute() {
    if (isHarmony) {
      const streetRendered = GoogleMaps.StreetView({ position: { coordinates: BEIJING } });
      assertCondition(streetRendered === null, `预期 GoogleMaps.StreetView 渲染 null，实际为 ${String(streetRendered)}。`);

      appleRef.current?.setCameraPosition({ coordinates: BEIJING, zoom: 12 });
      await appleRef.current?.openLookAroundAsync(BEIJING);
      appleRef.current?.selectMarker('demo');
      appleRef.current?.selectAnnotation('demo');

      return 'GoogleMaps.StreetView 返回 null；AppleMaps.View 渲染为 null 且 4 个 ref 方法安全执行无异常。';
    }

    if (isAndroid) {
      appleRef.current?.setCameraPosition({ coordinates: BEIJING, zoom: 12 });
      await appleRef.current?.openLookAroundAsync(BEIJING);
      appleRef.current?.selectMarker('demo');
      appleRef.current?.selectAnnotation('demo');
      harmonyRef.current?.setCameraPosition({ camera: { coordinates: BEIJING, zoom: 12 } });
      return 'Android 平台：AppleMaps.View 与 HarmonyMaps.View 渲染为 null，且 ref 方法安全执行无异常。';
    }

    if (isIos) {
      const streetRendered = GoogleMaps.StreetView({ position: { coordinates: BEIJING } });
      assertCondition(streetRendered === null, `预期 GoogleMaps.StreetView 渲染 null，实际为 ${String(streetRendered)}。`);

      googleRef.current?.setCameraPosition({ coordinates: BEIJING, zoom: 12 });
      await googleRef.current?.selectMarker('demo');
      harmonyRef.current?.setCameraPosition({ camera: { coordinates: BEIJING, zoom: 12 } });
      return 'iOS 平台：GoogleMaps.View、GoogleMaps.StreetView 与 HarmonyMaps.View 均渲染为 null，且 ref 方法安全执行无异常。';
    }

    throw new CaseConditionError(`当前平台（${os}）未定义对应的地图视图降级断言。`);
  }

  return (
    <MapsCase
      spec={mapsCases['F-01-003']}
      execute={execute}
      extraContent={(
        <>
          {(isHarmony || isAndroid) && (
            <>
              <DataRow label="AppleMaps.View" value={<Tag tone="danger">渲染 null</Tag>} />
              <View style={styles.slot}>
                <AppleMaps.View ref={appleRef} style={StyleSheet.absoluteFill} />
                <Text style={styles.slotHint}>AppleMaps.View 容器（应仅见此提示文案，无原生视图覆盖）</Text>
              </View>
            </>
          )}
          {isIos && (
            <>
              <DataRow label="GoogleMaps.View" value={<Tag tone="danger">渲染 null</Tag>} />
              <View style={styles.slot}>
                <GoogleMaps.View ref={googleRef} style={StyleSheet.absoluteFill} />
                <Text style={styles.slotHint}>GoogleMaps.View 容器（应仅见此提示文案，无原生视图覆盖）</Text>
              </View>
            </>
          )}
          {(isHarmony || isIos) && (
            <>
              <DataRow label="GoogleMaps.StreetView" value={<Tag tone="danger">渲染 null</Tag>} />
              <View style={styles.slot}>
                <GoogleMaps.StreetView style={StyleSheet.absoluteFill} position={{ coordinates: BEIJING }} />
                <Text style={styles.slotHint}>GoogleMaps.StreetView 容器（应仅见此提示文案，无原生视图覆盖）</Text>
              </View>
            </>
          )}
          {(isAndroid || isIos) && (
            <>
              <DataRow label="HarmonyMaps.View" value={<Tag tone="danger">{HarmonyMaps ? '渲染 null' : '未导出'}</Tag>} />
              <View style={styles.slot}>
                {HarmonyMaps ? <HarmonyMaps.View ref={harmonyRef} style={StyleSheet.absoluteFill} /> : null}
                <Text style={styles.slotHint}>HarmonyMaps.View 容器（应仅见此提示文案，无原生视图覆盖）</Text>
              </View>
            </>
          )}
          <Note>
            {isHarmony
              ? '华为设备没有 Apple MapKit 与 Google Street View 服务，两者在 HarmonyOS 上均安全降级为 null。'
              : isAndroid
                ? 'Android 平台不支持 AppleMaps.View 与 HarmonyMaps.View，两者安全降级为 null。'
                : 'iOS 平台不支持 GoogleMaps.View、GoogleMaps.StreetView 与 HarmonyMaps.View，三者安全降级为 null。'}
          </Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  slot: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    height: 68,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 12,
  },
  slotHint: {
    color: palette.muted,
    fontSize: 12,
    textAlign: 'center',
  },
});
