import type { CameraMoveEvent } from 'expo-maps';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, DataRow, Note, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import {
  BEIJING,
  assertCondition,
  assertMapReadyOrCondition,
  formatCameraMove,
  formatCoords,
  getHarmonyMaps,
} from '../helpers';

const INITIAL_COUNTS = {
  mapClick: 0,
  mapLongClick: 0,
  poiClick: 0,
  cameraMove: 0,
  cameraIdle: 0,
  mapError: 0,
};

export default function MapsEventsCase() {
  const HarmonyMaps = getHarmonyMaps();
  const [ready, setReady] = useState(false);
  const [lastError, setLastError] = useState('');
  const [counts, setCounts] = useState(INITIAL_COUNTS);
  const [lastCamera, setLastCamera] = useState<CameraMoveEvent | null>(null);
  const [logs, setLogs] = useState<string[]>([]);

  function pushLog(entry: string) {
    setLogs(prev => [entry, ...prev.slice(0, 7)]);
  }

  function execute() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`HarmonyMaps.View 为 HarmonyOS（HMS Map Kit）平台特有视图，当前平台（${Platform.OS}）不适用；Android 请测 GoogleMaps.View（F-04-001 / F-05-008 / F-05-009），iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    assertCondition(HarmonyMaps !== null, '未检测到 HarmonyMaps 命名空间。');
    assertMapReadyOrCondition(ready, lastError);
    return `click=${counts.mapClick}, longClick=${counts.mapLongClick}, poi=${counts.poiClick}, move=${counts.cameraMove}, idle=${counts.cameraIdle}, error=${counts.mapError}\n最近日志：${logs[0] ?? '无'}`;
  }

  return (
    <MapsCase
      spec={mapsCases['F-03-003']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.mapBox}>
            {HarmonyMaps
              ? (
                  <HarmonyMaps.View
                    style={styles.map}
                    mapType={HarmonyMaps.MapType.STANDARD}
                    initialCamera={{ coordinates: BEIJING, zoom: 14 }}
                    onMapReady={() => setReady(true)}
                    onMapClick={(event) => {
                      setCounts(c => ({ ...c, mapClick: c.mapClick + 1 }));
                      pushLog(`onMapClick(${formatCoords(event.coordinates)})`);
                    }}
                    onMapLongClick={(event) => {
                      setCounts(c => ({ ...c, mapLongClick: c.mapLongClick + 1 }));
                      pushLog(`onMapLongClick(${formatCoords(event.coordinates)})`);
                    }}
                    onPOIClick={(event) => {
                      setCounts(c => ({ ...c, poiClick: c.poiClick + 1 }));
                      pushLog(`onPOIClick(${event.name} @ ${formatCoords(event.coordinates)})`);
                    }}
                    onCameraMove={(event) => {
                      setCounts(c => ({ ...c, cameraMove: c.cameraMove + 1 }));
                      setLastCamera(event);
                    }}
                    onCameraIdle={() => {
                      setCounts(c => ({ ...c, cameraIdle: c.cameraIdle + 1 }));
                      pushLog('onCameraIdle');
                    }}
                    onMapError={(event) => {
                      setLastError(event.message);
                      setCounts(c => ({ ...c, mapError: c.mapError + 1 }));
                      pushLog(`onMapError(${event.message})`);
                    }}
                  />
                )
              : <Text style={styles.placeholder}>HarmonyMaps 命名空间不可用</Text>}
          </View>
          <DataRow
            label="单击 / 长按 / POI"
            value={`${counts.mapClick} / ${counts.mapLongClick} / ${counts.poiClick}`}
          />
          <DataRow
            label="cameraMove / Idle / Error"
            value={`${counts.cameraMove} / ${counts.cameraIdle} / ${counts.mapError}`}
          />
          <DataRow label="最近相机" value={formatCameraMove(lastCamera)} />
          <View style={styles.logBox}>
            <Text selectable style={styles.logText}>
              {logs.length > 0 ? logs.join('\n') : '请在地图上单击、长按或拖动以观测事件'}
            </Text>
          </View>
          <ActionButton
            label="清空事件记录"
            tone="secondary"
            onPress={() => {
              setCounts(INITIAL_COUNTS);
              setLogs([]);
            }}
          />
          <Note>onPOIClick 依赖底图瓦片数据，仅在工程配置了 AGC Map Kit client_id 并显示 POI 标签后可点击触发。</Note>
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
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    padding: 10,
  },
  logText: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 17,
  },
});
