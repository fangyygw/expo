import type { CameraMoveEvent, CameraPosition } from 'expo-maps';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import {
  BEIJING,
  type HarmonyMapsNamespace,
  SHANGHAI,
  SHENZHEN,
  assertCondition,
  assertMapReadyOrCondition,
  formatCameraMove,
  getHarmonyMaps,
} from '../helpers';

export default function MapsCameraZoomCase() {
  const HarmonyMaps = getHarmonyMaps();
  const mapRef = useRef<HarmonyMapsNamespace.MapView>(null);
  const [cameraProp, setCameraProp] = useState<CameraPosition | undefined>(undefined);
  const [zoomLimited, setZoomLimited] = useState(false);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [lastCamera, setLastCamera] = useState<CameraMoveEvent | null>(null);
  const [idleCount, setIdleCount] = useState(0);
  const [lastAction, setLastAction] = useState('初始北京 (zoom=12)');

  function execute() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`HarmonyMaps.View 为 HarmonyOS（HMS Map Kit）平台特有视图，当前平台（${Platform.OS}）不适用；Android 请测 GoogleMaps.View（F-04-001 / F-05-008 / F-05-009），iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    assertCondition(HarmonyMaps !== null, '未检测到 HarmonyMaps 命名空间。');
    assertMapReadyOrCondition(ready, mapError);
    return `最近操作=${lastAction}\n缩放限制=${zoomLimited ? '10–14' : '默认 (2–20)'}\nonCameraIdle=${idleCount} 次\n当前相机=${formatCameraMove(lastCamera)}`;
  }

  return (
    <MapsCase
      spec={mapsCases['F-02-002']}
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
                    initialCamera={{ coordinates: BEIJING, zoom: 12 }}
                    camera={cameraProp}
                    properties={zoomLimited ? { minZoomPreference: 10, maxZoomPreference: 14 } : {}}
                    uiSettings={{ zoomControlsEnabled: true, scaleBarEnabled: true }}
                    onMapReady={() => setReady(true)}
                    onMapError={event => setMapError(event.message)}
                    onCameraMove={event => setLastCamera(event)}
                    onCameraIdle={() => setIdleCount(c => c + 1)}
                  />
                )
              : <Text style={styles.placeholder}>HarmonyMaps 命名空间不可用</Text>}
          </View>
          <DataRow label="最近操作" value={lastAction} />
          <DataRow label="缩放范围限制" value={zoomLimited ? '10 – 14' : '默认 (2 – 20)'} />
          <DataRow label="相机状态" value={formatCameraMove(lastCamera)} />
          <DataRow label="onCameraIdle 次数" value={String(idleCount)} />
          <ActionRow>
            <ActionButton
              label="动画飞往上海 (ref)"
              onPress={() => {
                mapRef.current?.setCameraPosition({ camera: { coordinates: SHANGHAI, zoom: 13 }, animated: true });
                setLastAction('ref.setCameraPosition(上海, animated=true)');
              }}
            />
            <ActionButton
              label="瞬时切回北京 (ref)"
              tone="secondary"
              onPress={() => {
                mapRef.current?.setCameraPosition({ camera: { coordinates: BEIJING, zoom: 12 }, animated: false });
                setLastAction('ref.setCameraPosition(北京, animated=false)');
              }}
            />
            <ActionButton
              label="受控 camera 到深圳"
              tone="secondary"
              onPress={() => {
                setCameraProp({ coordinates: SHENZHEN, zoom: 12.5 });
                setLastAction('受控 camera prop -> 深圳 (12.5)');
              }}
            />
          </ActionRow>
          <ActionRow>
            <ActionButton
              label={zoomLimited ? '恢复默认缩放 2–20' : '限制缩放 10–14'}
              tone="secondary"
              onPress={() => {
                const next = !zoomLimited;
                setZoomLimited(next);
                setLastAction(next ? '开启缩放限制 [10, 14]' : '恢复默认缩放 [2, 20]');
              }}
            />
            <ActionButton
              label="尝试 zoom=18"
              tone="secondary"
              onPress={() => {
                mapRef.current?.setCameraPosition({ camera: { coordinates: BEIJING, zoom: 18 }, animated: false });
                setLastAction('尝试设置 zoom=18（限制开启时应夹到 14）');
              }}
            />
            <ActionButton
              label="尝试 zoom=5"
              tone="secondary"
              onPress={() => {
                mapRef.current?.setCameraPosition({ camera: { coordinates: BEIJING, zoom: 5 }, animated: false });
                setLastAction('尝试设置 zoom=5（限制开启时应夹到 10）');
              }}
            />
          </ActionRow>
          <Note>
            受控 camera prop 在值变化时瞬时移动，值未变时重渲染不会拉回用户拖走的地图；setCameraPosition(animated=true) 执行 300ms 动画。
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
