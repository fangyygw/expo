import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import {
  BEIJING,
  type HarmonyMapsNamespace,
  PALACE,
  assertCondition,
  assertMapReadyOrCondition,
  formatCoords,
  getHarmonyMaps,
} from '../helpers';

// 华为 Map Kit 官方室内图示例坐标（南京支持室内图的商业建筑）
const INDOOR_SAMPLE = { latitude: 31.979227, longitude: 118.762245 };

export default function MapsUiLayersLocationCase() {
  const HarmonyMaps = getHarmonyMaps();
  const mapRef = useRef<HarmonyMapsNamespace.MapView>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [zoom, setZoom] = useState<number>(14);
  const [controlsOn, setControlsOn] = useState(true);
  const [gesturesOn, setGesturesOn] = useState(true);
  const [traffic, setTraffic] = useState(false);
  const [buildings, setBuildings] = useState(true);
  const [indoor, setIndoor] = useState(false);
  const [userLocation, setUserLocation] = useState<HarmonyMapsNamespace.UserLocation | undefined>({
    coordinates: { latitude: 39.909, longitude: 116.412 },
    followUserLocation: false,
  });

  function toggleIndoor() {
    setIndoor((prev) => {
      const next = !prev;
      if (next) {
        mapRef.current?.setCameraPosition({
          camera: { coordinates: INDOOR_SAMPLE, zoom: 18 },
          animated: true,
        });
      }
      return next;
    });
  }

  function execute() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`HarmonyMaps.View 为 HarmonyOS（HMS Map Kit）平台特有视图，当前平台（${Platform.OS}）不适用；Android 请测 GoogleMaps.View（F-04-001 / F-05-008 / F-05-009），iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    assertCondition(HarmonyMaps !== null, '未检测到 HarmonyMaps 命名空间。');
    assertMapReadyOrCondition(ready, mapError);
    const locSummary = userLocation
      ? `${formatCoords(userLocation.coordinates)} (follow=${String(userLocation.followUserLocation)})`
      : '已关闭';
    return `控件=${String(controlsOn)}，手势=${String(gesturesOn)}，路况=${String(traffic)}，楼块=${String(buildings)}，室内=${String(indoor)}，zoom=${zoom.toFixed(1)}\nuserLocation=${locSummary}`;
  }

  return (
    <MapsCase
      spec={mapsCases['F-02-003']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.mapBox}>
            {HarmonyMaps
              ? (
                  <HarmonyMaps.View
                    ref={mapRef}
                    style={styles.map}
                    mapType={HarmonyMaps.MapType.STANDARD}
                    initialCamera={{ coordinates: BEIJING, zoom: 14 }}
                    uiSettings={{
                      compassEnabled: controlsOn,
                      scaleBarEnabled: controlsOn,
                      zoomControlsEnabled: controlsOn,
                      myLocationButtonEnabled: controlsOn,
                      rotationGesturesEnabled: gesturesOn,
                      scrollGesturesEnabled: gesturesOn,
                      zoomGesturesEnabled: gesturesOn,
                      tiltGesturesEnabled: gesturesOn,
                    }}
                    properties={{
                      isTrafficEnabled: traffic,
                      isBuildingEnabled: buildings,
                      isIndoorEnabled: indoor,
                    }}
                    userLocation={userLocation}
                    onCameraMove={event => setZoom(event.zoom)}
                    onMapReady={() => setReady(true)}
                    onMapError={event => setMapError(event.message)}
                  />
                )
              : <Text style={styles.placeholder}>HarmonyMaps 命名空间不可用</Text>}
          </View>
          <DataRow label="控件 / 手势" value={`${controlsOn ? '开' : '关'} / ${gesturesOn ? '开' : '关'}`} />
          <DataRow label="路况 / 楼块 / 室内" value={`${traffic ? '开' : '关'} / ${buildings ? '开' : '关'} / ${indoor ? '开' : '关'}（当前 zoom=${zoom.toFixed(1)}）`} />
          <DataRow
            label="userLocation"
            value={userLocation ? `${formatCoords(userLocation.coordinates)} · 跟随=${String(userLocation.followUserLocation)}` : '未设置（定位层关闭）'}
          />
          <ActionRow>
            <ActionButton
              label={`地图控件：${controlsOn ? '开' : '关'}`}
              tone="secondary"
              onPress={() => setControlsOn(v => !v)}
            />
            <ActionButton
              label={`手势交互：${gesturesOn ? '开' : '关'}`}
              tone="secondary"
              onPress={() => setGesturesOn(v => !v)}
            />
            <ActionButton
              label={`路况：${traffic ? '开' : '关'}`}
              tone="secondary"
              onPress={() => setTraffic(v => !v)}
            />
            <ActionButton
              label={`3D 楼块：${buildings ? '开' : '关'}`}
              tone="secondary"
              onPress={() => setBuildings(v => !v)}
            />
            <ActionButton
              label={`室内图：${indoor ? '开' : '关'}`}
              tone="secondary"
              onPress={toggleIndoor}
            />
          </ActionRow>
          <ActionRow>
            <ActionButton
              label="定位室内图示例(zoom=18)"
              tone="secondary"
              onPress={() => {
                setIndoor(true);
                mapRef.current?.setCameraPosition({
                  camera: { coordinates: INDOOR_SAMPLE, zoom: 18 },
                  animated: true,
                });
              }}
            />
            <ActionButton
              label="回到北京(zoom=14)"
              tone="secondary"
              onPress={() => {
                mapRef.current?.setCameraPosition({
                  camera: { coordinates: BEIJING, zoom: 14 },
                  animated: true,
                });
              }}
            />
          </ActionRow>
          <ActionRow>
            <ActionButton
              label="注入定位点"
              tone="secondary"
              onPress={() => setUserLocation({
                coordinates: { latitude: 39.909, longitude: 116.412 },
                followUserLocation: false,
              })}
            />
            <ActionButton
              label="移动定位点并跟随"
              tone="secondary"
              onPress={() => setUserLocation({
                coordinates: PALACE,
                followUserLocation: true,
              })}
            />
            <ActionButton
              label="关闭定位点"
              tone="secondary"
              onPress={() => setUserLocation(undefined)}
            />
          </ActionRow>
          <Note>
            移除 userLocation 且未开启 properties.isMyLocationEnabled 时定位层自动关闭；HMS Map Kit 室内图及楼层切换控件仅在 zoom ≥ 17 且位于支持室内图的商场/机场等建筑区域内显示（开启「室内图」时会自动飞往示例建筑并放大到 zoom=18）。
          </Note>
        </>
      )}
    />
  );
}

const styles = StyleSheet.create({
  mapBox: {
    alignItems: 'center',
    backgroundColor: palette.canvas,
    borderRadius: 10,
    height: 280,
    justifyContent: 'center',
    overflow: 'hidden',
    width: '100%',
  },
  map: {
    height: '100%',
    width: '100%',
  },
  placeholder: {
    color: palette.muted,
    fontSize: 13,
  },
});
