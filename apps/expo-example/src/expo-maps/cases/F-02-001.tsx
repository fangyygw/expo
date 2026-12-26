import type { CameraMoveEvent } from 'expo-maps';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Tag, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import {
  BEIJING,
  type HarmonyMapsNamespace,
  assertCondition,
  assertMapReadyOrCondition,
  formatCameraMove,
  getHarmonyMaps,
} from '../helpers';

const MAP_TYPES: readonly HarmonyMapsNamespace.MapType[] = [
  'STANDARD',
  'NONE',
  'TERRAIN',
  'SATELLITE',
  'HYBRID',
];

const COLOR_SCHEMES: readonly HarmonyMapsNamespace.MapColorScheme[] = [
  'LIGHT',
  'DARK',
  'FOLLOW_SYSTEM',
];

const PADDED_INSETS: HarmonyMapsNamespace.ContentPadding = { top: 24, bottom: 48, start: 24, end: 24 };
const ZERO_INSETS: HarmonyMapsNamespace.ContentPadding = { top: 0, bottom: 0, start: 0, end: 0 };

export default function MapsInitAppearanceCase() {
  const HarmonyMaps = getHarmonyMaps();
  const [mapType, setMapType] = useState<HarmonyMapsNamespace.MapType>('STANDARD');
  const [colorScheme, setColorScheme] = useState<HarmonyMapsNamespace.MapColorScheme>('FOLLOW_SYSTEM');
  const [padded, setPadded] = useState(false);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [lastCamera, setLastCamera] = useState<CameraMoveEvent | null>(null);
  const [mapError, setMapError] = useState('');

  function execute() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`HarmonyMaps.View 为 HarmonyOS（HMS Map Kit）平台特有视图，当前平台（${Platform.OS}）不适用；Android 请测 GoogleMaps.View（F-04-001 / F-05-008 / F-05-009），iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    assertCondition(HarmonyMaps !== null, '未检测到 HarmonyMaps 命名空间。');
    assertMapReadyOrCondition(ready, mapError);
    return `ready=${String(ready)}，loaded=${String(loaded)}，mapType=${mapType}，colorScheme=${colorScheme}，padding=${padded ? '24/48' : '0'}\ncamera=${formatCameraMove(lastCamera)}`;
  }

  return (
    <MapsCase
      spec={mapsCases['F-02-001']}
      execute={execute}
      manual
      extraContent={(
        <>
          <View style={styles.mapBox}>
            {HarmonyMaps
              ? (
                  <HarmonyMaps.View
                    style={styles.map}
                    mapType={mapType}
                    colorScheme={colorScheme}
                    initialCamera={{ coordinates: BEIJING, zoom: 12 }}
                    contentPadding={padded ? PADDED_INSETS : ZERO_INSETS}
                    uiSettings={{ compassEnabled: true, scaleBarEnabled: true }}
                    onMapReady={() => setReady(true)}
                    onMapLoaded={() => setLoaded(true)}
                    onCameraMove={event => setLastCamera(event)}
                    onMapError={event => setMapError(event.message)}
                  />
                )
              : <Text style={styles.placeholder}>HarmonyMaps 命名空间不可用</Text>}
          </View>
          <DataRow
            label="生命周期"
            value={(
              <Tag tone={ready ? 'success' : 'neutral'}>
                {`ready=${String(ready)} · loaded=${String(loaded)}`}
              </Tag>
            )}
          />
          <DataRow label="mapType / colorScheme" value={`${mapType} / ${colorScheme}`} />
          <DataRow label="最近 onCameraMove" value={formatCameraMove(lastCamera)} />
          {mapError ? <Note>onMapError：{mapError}</Note> : null}
          <ActionRow>
            {MAP_TYPES.map(item => (
              <ActionButton
                key={item}
                label={item}
                tone={mapType === item ? 'primary' : 'secondary'}
                onPress={() => setMapType(item)}
              />
            ))}
          </ActionRow>
          <ActionRow>
            {COLOR_SCHEMES.map(item => (
              <ActionButton
                key={item}
                label={item}
                tone={colorScheme === item ? 'primary' : 'secondary'}
                onPress={() => setColorScheme(item)}
              />
            ))}
            <ActionButton
              label={padded ? '清除内边距 (0)' : '应用内边距 (24/48)'}
              tone="secondary"
              onPress={() => setPadded(prev => !prev)}
            />
          </ActionRow>
          <Note>
            未在 AGC 配置 Map Kit client_id 时，onMapReady 与控件/覆盖物照常工作，但底图瓦片空白且 onMapLoaded 不会触发。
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
