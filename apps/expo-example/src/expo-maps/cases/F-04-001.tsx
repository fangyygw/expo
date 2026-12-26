import { GoogleMaps } from 'expo-maps';
import type { CameraMoveEvent } from 'expo-maps';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import { SHANGHAI, assertCondition, assertMapReadyOrCondition, formatCameraMove, hasAndroidGoogleMapsApiKey } from '../helpers';

const BUND = { latitude: 31.2397, longitude: 121.4998 };
const LUJIAZUI = { latitude: 31.2397, longitude: 121.5055 };

const SHANGHAI_MARKERS: GoogleMaps.Marker[] = [
  { id: 'bund', coordinates: BUND, title: '外滩', snippet: 'GoogleMaps.View 透传标记' },
  { id: 'lujiazui', coordinates: LUJIAZUI, title: '陆家嘴', snippet: '金融中心' },
];

const SHANGHAI_CIRCLES: GoogleMaps.Circle[] = [
  {
    id: 'huangpu',
    center: SHANGHAI,
    radius: 1000,
    color: '#007AFF22',
    lineColor: '#007AFF',
    lineWidth: 2,
  },
];

export default function MapsGoogleCompatCase() {
  const mapRef = useRef<GoogleMaps.MapView>(null);
  const [mapType, setMapType] = useState<GoogleMaps.MapType>(GoogleMaps.MapType.NORMAL);
  const [ready, setReady] = useState(false);
  const [lastCamera, setLastCamera] = useState<CameraMoveEvent | null>(null);
  const [lastMarker, setLastMarker] = useState('—');
  const [refLog, setRefLog] = useState('尚未执行 Ref 命令');
  const canRenderGoogleMaps = hasAndroidGoogleMapsApiKey();

  async function execute() {
    if (Platform.OS === 'ios') {
      throw new CaseConditionError(`GoogleMaps.View 为 Android / HarmonyOS 兼容视图，当前平台（${Platform.OS}）不适用；iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    if (!canRenderGoogleMaps) {
      throw new CaseConditionError(
        '当前 Android 宿主未配置 Google Maps API Key（com.google.android.geo.API_KEY），挂载 GoogleMaps.View 会触发 GMS SDK IllegalStateException 原生崩溃；请在 app.json 配置 android.config.googleMaps.apiKey 后重编测试。'
      );
    }
    assertCondition(mapRef.current !== null, 'GoogleMaps.View ref 尚未挂载。');
    assertMapReadyOrCondition(ready, '');
    mapRef.current.setCameraPosition({ coordinates: LUJIAZUI, zoom: 14, duration: 300 });
    await mapRef.current.selectMarker('bund', { zoom: 15, moveCamera: true });
    const summary = `GoogleMaps.View Ref 命令执行成功；mapType=${mapType}，camera=${formatCameraMove(lastCamera)}`;
    setRefLog('setCameraPosition + selectMarker("bund") 成功');
    return summary;
  }

  return (
    <MapsCase
      spec={mapsCases['F-04-001']}
      execute={execute}
      manual
      extraContent={(
        <>
          {canRenderGoogleMaps ? (
            <View style={styles.mapBox}>
              <GoogleMaps.View
                ref={mapRef}
                style={styles.map}
                cameraPosition={{ coordinates: SHANGHAI, zoom: 12 }}
                properties={{ mapType }}
                uiSettings={{
                  compassEnabled: true,
                  zoomControlsEnabled: true,
                  mapToolbarEnabled: true,
                }}
                mapOptions={{ mapId: 'unsupported-google-map-id-demo' }}
                markers={SHANGHAI_MARKERS}
                circles={SHANGHAI_CIRCLES}
                onMapLoaded={() => setReady(true)}
                onCameraMove={(event) => {
                  setReady(true);
                  setLastCamera(event);
                }}
                onMarkerClick={marker => setLastMarker(`${String(marker.id)} (${marker.title ?? ''})`)}
              />
            </View>
          ) : (
            <Note>
              当前 Android 宿主未配置 Google Maps API Key（com.google.android.geo.API_KEY），为避免 GMS Maps SDK 原生崩溃已跳过视图挂载。
            </Note>
          )}
          <DataRow label="GoogleMaps.MapType" value={mapType} />
          <DataRow label="相机状态" value={formatCameraMove(lastCamera)} />
          <DataRow label="最近点击标记" value={lastMarker} />
          <DataRow label="Ref 状态" value={refLog} />
          <ActionRow>
            <ActionButton
              label="NORMAL → STANDARD"
              tone={mapType === GoogleMaps.MapType.NORMAL ? 'primary' : 'secondary'}
              onPress={() => setMapType(GoogleMaps.MapType.NORMAL)}
            />
            <ActionButton
              label="SATELLITE"
              tone={mapType === GoogleMaps.MapType.SATELLITE ? 'primary' : 'secondary'}
              onPress={() => setMapType(GoogleMaps.MapType.SATELLITE)}
            />
            <ActionButton
              label="HYBRID"
              tone={mapType === GoogleMaps.MapType.HYBRID ? 'primary' : 'secondary'}
              onPress={() => setMapType(GoogleMaps.MapType.HYBRID)}
            />
            <ActionButton
              label="TERRAIN"
              tone={mapType === GoogleMaps.MapType.TERRAIN ? 'primary' : 'secondary'}
              onPress={() => setMapType(GoogleMaps.MapType.TERRAIN)}
            />
          </ActionRow>
          <ActionRow>
            <ActionButton
              label="动画移动到陆家嘴 (duration=300)"
              tone="secondary"
              onPress={() => {
                mapRef.current?.setCameraPosition({ coordinates: LUJIAZUI, zoom: 14, duration: 300 });
                setRefLog('setCameraPosition(陆家嘴, duration=300)');
              }}
            />
            <ActionButton
              label="瞬时移回外滩 (duration=0)"
              tone="secondary"
              onPress={() => {
                mapRef.current?.setCameraPosition({ coordinates: BUND, zoom: 13, duration: 0 });
                setRefLog('setCameraPosition(外滩, duration=0)');
              }}
            />
            <ActionButton
              label="选中外滩标记"
              tone="secondary"
              onPress={() => {
                void mapRef.current?.selectMarker('bund', { zoom: 15 }).then(
                  () => setRefLog('selectMarker("bund") 成功'),
                  (error) => {
                    const msg = error instanceof Error ? error.message : String(error);
                    setRefLog(`selectMarker 失败: ${msg}`);
                  }
                );
              }}
            />
          </ActionRow>
          <Note>
            GoogleMaps.View 在 HarmonyOS 上自动转换为 HarmonyMapView；
            mapOptions.mapId 与 uiSettings.mapToolbarEnabled 会被忽略并在控制台告警一次。
          </Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  mapBox: {
    borderRadius: 10,
    height: 290,
    overflow: 'hidden',
    width: '100%',
  },
  map: {
    height: '100%',
    width: '100%',
  },
});
