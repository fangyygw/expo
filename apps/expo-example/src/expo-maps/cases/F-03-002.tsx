import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import {
  BASE_CIRCLES,
  BASE_POLYGONS,
  BASE_POLYLINES,
  BEIJING,
  type HarmonyMapsNamespace,
  LAKE,
  PALACE,
  TOWER,
  assertCondition,
  assertMapReadyOrCondition,
  getHarmonyMaps,
} from '../helpers';

const ALT_POLYLINES: HarmonyMapsNamespace.Polyline[] = [
  {
    id: 'walk',
    coordinates: [PALACE, BEIJING, LAKE],
    color: '#FF9500EE',
    width: 10,
    geodesic: false,
  },
];

const ALT_POLYGONS: HarmonyMapsNamespace.Polygon[] = [
  {
    id: 'district',
    coordinates: [
      { latitude: 39.922, longitude: 116.395 },
      { latitude: 39.922, longitude: 116.418 },
      { latitude: 39.898, longitude: 116.418 },
      { latitude: 39.898, longitude: 116.395 },
    ],
    color: '#34C75933',
    lineColor: '#248A3D',
    lineWidth: 3,
  },
];

const ALT_CIRCLES: HarmonyMapsNamespace.Circle[] = [
  {
    id: 'range',
    center: TOWER,
    radius: 1600,
    color: '#AF52DE2A',
    lineColor: '#AF52DE',
    lineWidth: 3,
  },
];

export default function MapsOverlaysCase() {
  const HarmonyMaps = getHarmonyMaps();
  const [visible, setVisible] = useState(true);
  const [altStyle, setAltStyle] = useState(false);
  const [includeInvalid, setIncludeInvalid] = useState(false);
  const [lastClick, setLastClick] = useState('尚未点击覆盖物');
  const [clickCounts, setClickCounts] = useState({ polyline: 0, polygon: 0, circle: 0 });
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState('');

  const polylines: HarmonyMapsNamespace.Polyline[] | undefined = visible
    ? [
        ...(altStyle ? ALT_POLYLINES : BASE_POLYLINES),
        ...(includeInvalid ? [{ id: 'bad-line', coordinates: [BEIJING], width: 4 }] : []),
      ]
    : undefined;

  const polygons: HarmonyMapsNamespace.Polygon[] | undefined = visible
    ? [
        ...(altStyle ? ALT_POLYGONS : BASE_POLYGONS),
        ...(includeInvalid ? [{ id: 'bad-poly', coordinates: [BEIJING, PALACE] }] : []),
      ]
    : undefined;

  const circles: HarmonyMapsNamespace.Circle[] | undefined = visible
    ? [
        ...(altStyle ? ALT_CIRCLES : BASE_CIRCLES),
        ...(includeInvalid ? [{ id: 'bad-circle', center: BEIJING, radius: 0 }] : []),
      ]
    : undefined;

  function execute() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`HarmonyMaps.View 为 HarmonyOS（HMS Map Kit）平台特有视图，当前平台（${Platform.OS}）不适用；Android 请测 GoogleMaps.View（F-04-001 / F-05-008 / F-05-009），iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    assertCondition(HarmonyMaps !== null, '未检测到 HarmonyMaps 命名空间。');
    assertMapReadyOrCondition(ready, mapError);
    return `visible=${String(visible)}，altStyle=${String(altStyle)}，includeInvalid=${String(includeInvalid)}\n点击计数(line/poly/circle)=${clickCounts.polyline}/${clickCounts.polygon}/${clickCounts.circle}\n最近点击=${lastClick}`;
  }

  return (
    <MapsCase
      spec={mapsCases['F-03-002']}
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
                    initialCamera={{ coordinates: BEIJING, zoom: 13 }}
                    polylines={polylines}
                    polygons={polygons}
                    circles={circles}
                    onMapReady={() => setReady(true)}
                    onMapError={event => setMapError(event.message)}
                    onPolylineClick={(item) => {
                      setClickCounts(c => ({ ...c, polyline: c.polyline + 1 }));
                      setLastClick(`onPolylineClick: ${String(item.id)}`);
                    }}
                    onPolygonClick={(item) => {
                      setClickCounts(c => ({ ...c, polygon: c.polygon + 1 }));
                      setLastClick(`onPolygonClick: ${String(item.id)}`);
                    }}
                    onCircleClick={(item) => {
                      setClickCounts(c => ({ ...c, circle: c.circle + 1 }));
                      setLastClick(`onCircleClick: ${String(item.id)}`);
                    }}
                  />
                )
              : <Text style={styles.placeholder}>HarmonyMaps 命名空间不可用</Text>}
          </View>
          <DataRow label="最近点击事件" value={lastClick} />
          <DataRow
            label="线 / 面 / 圆点击数"
            value={`${clickCounts.polyline} / ${clickCounts.polygon} / ${clickCounts.circle}`}
          />
          {mapError ? <Note>onMapError：{mapError}</Note> : null}
          <ActionRow>
            <ActionButton
              label={visible ? '隐藏覆盖物' : '显示覆盖物'}
              tone="secondary"
              onPress={() => setVisible(v => !v)}
            />
            <ActionButton
              label={altStyle ? '恢复初始样式' : '切换样式与坐标'}
              tone="secondary"
              onPress={() => setAltStyle(v => !v)}
            />
            <ActionButton
              label={includeInvalid ? '移除非法条目' : '混入非法条目测试'}
              tone="secondary"
              onPress={() => setIncludeInvalid(v => !v)}
            />
          </ActionRow>
          <Note>
            非法条目（1 点折线、2 点多边形、半径 0 圆）在原生层自动跳过，不阻塞其余合法覆盖物的绘制与点击回调。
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
    height: 290,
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
