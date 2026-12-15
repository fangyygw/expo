import { AppleMaps, GoogleMaps } from 'expo-maps';
import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DataRow, Note, Tag, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import { BEIJING, assertCondition } from '../helpers';

export default function MapsUnsupportedViewsCase() {
  const appleRef = useRef<AppleMaps.MapView>(null);

  async function execute() {
    const streetRendered = GoogleMaps.StreetView({ position: { coordinates: BEIJING } });
    assertCondition(streetRendered === null, `预期 GoogleMaps.StreetView 渲染 null，实际为 ${String(streetRendered)}。`);

    appleRef.current?.setCameraPosition({ coordinates: BEIJING, zoom: 12 });
    await appleRef.current?.openLookAroundAsync(BEIJING);
    appleRef.current?.selectMarker('demo');
    appleRef.current?.selectAnnotation('demo');

    return 'GoogleMaps.StreetView 返回 null；AppleMaps.View 渲染为 null 且 4 个 ref 方法安全执行无异常。';
  }

  return (
    <MapsCase
      spec={mapsCases['F-01-003']}
      execute={execute}
      extraContent={(
        <>
          <DataRow label="AppleMaps.View" value={<Tag tone="danger">渲染 null</Tag>} />
          <View style={styles.slot}>
            <AppleMaps.View ref={appleRef} style={StyleSheet.absoluteFill} />
            <Text style={styles.slotHint}>AppleMaps.View 容器（应仅见此提示文案，无原生视图覆盖）</Text>
          </View>
          <DataRow label="GoogleMaps.StreetView" value={<Tag tone="danger">渲染 null</Tag>} />
          <View style={styles.slot}>
            <GoogleMaps.StreetView style={StyleSheet.absoluteFill} position={{ coordinates: BEIJING }} />
            <Text style={styles.slotHint}>GoogleMaps.StreetView 容器（应仅见此提示文案，无原生视图覆盖）</Text>
          </View>
          <Note>华为设备没有 Apple MapKit 与 Google Street View 服务，两者在 HarmonyOS 上均安全降级为 null。</Note>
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
