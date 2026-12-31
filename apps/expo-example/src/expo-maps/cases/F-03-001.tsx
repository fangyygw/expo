import { Image } from 'expo-image';
import type { ImageRef } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError } from '../../registry';
import sampleIconAsset from '../../../assets/image/sample.png';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MapsCase } from '../MapsCase';
import { mapsCases } from '../config';
import {
  BASE_MARKERS,
  BEIJING,
  type HarmonyMapsNamespace,
  TEMPLE,
  assertCondition,
  assertMapReadyOrCondition,
  getHarmonyMaps,
} from '../helpers';

export default function MapsMarkersSelectCase() {
  const HarmonyMaps = getHarmonyMaps();
  const mapRef = useRef<HarmonyMapsNamespace.MapView>(null);
  const [ready, setReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [markers, setMarkers] = useState<HarmonyMapsNamespace.Marker[]>(BASE_MARKERS);
  const [iconRef, setIconRef] = useState<ImageRef | null>(null);
  const [iconStatus, setIconStatus] = useState('默认图标');
  const [lastClicked, setLastClicked] = useState('尚未点击标记');
  const [selectStatus, setSelectStatus] = useState('—');

  const mountedRef = useRef(true);
  const iconLoadSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      iconRef?.release();
    };
  }, [iconRef]);

  const effectiveMarkers = markers.map(marker =>
    marker.id === 'palace' && iconRef
      ? { ...marker, icon: iconRef, anchor: { x: 0.5, y: 0.5 } }
      : marker
  );

  async function applyCustomIcon() {
    const requestSeq = ++iconLoadSeqRef.current;
    try {
      const loaded = await Image.loadAsync(sampleIconAsset, { maxWidth: 48, maxHeight: 48 });
      if (!mountedRef.current || requestSeq !== iconLoadSeqRef.current) {
        loaded.release();
        return;
      }
      const width = loaded.width;
      const height = loaded.height;
      setIconRef(loaded);
      setIconStatus(`已加载 ImageRef (${width}×${height})`);
    } catch (error) {
      if (mountedRef.current && requestSeq === iconLoadSeqRef.current) {
        setIconStatus(`加载失败：${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  function clearCustomIcon() {
    iconLoadSeqRef.current += 1;
    setIconRef(null);
    setIconStatus('已恢复默认图标');
  }

  async function selectById(id?: string, options?: HarmonyMapsNamespace.SelectMarkerOptions) {
    try {
      await mapRef.current?.selectMarker(id, options);
      setSelectStatus(id ? `已选中 ${id}` : '已取消选中');
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      setSelectStatus(`拒绝(${code ?? 'ERROR'}): ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  function toggleExtraMarker() {
    setMarkers((prev) => {
      const exists = prev.some(item => item.id === 'temple');
      if (exists) {
        return prev.filter(item => item.id !== 'temple');
      }
      return [
        ...prev,
        { id: 'temple', coordinates: TEMPLE, title: '天坛公园', snippet: '动态新增标记' },
      ];
    });
  }

  function updatePalaceTitle() {
    setMarkers(prev =>
      prev.map(item =>
        item.id === 'palace'
          ? {
              ...item,
              title: item.title === '故宫' ? '故宫博物院（已更新）' : '故宫',
            }
          : item
      )
    );
  }

  function execute() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(`HarmonyMaps.View 为 HarmonyOS（HMS Map Kit）平台特有视图，当前平台（${Platform.OS}）不适用；Android 请测 GoogleMaps.View（F-04-001 / F-05-008 / F-05-009），iOS 请测 AppleMaps.View（F-05-004 ~ F-05-007）。`);
    }
    assertCondition(HarmonyMaps !== null, '未检测到 HarmonyMaps 命名空间。');
    assertMapReadyOrCondition(ready, mapError);
    return `标记数=${effectiveMarkers.length}，图标=${iconStatus}，selectMarker=${selectStatus}，最近点击=${lastClicked}`;
  }

  const hasExtra = markers.some(item => item.id === 'temple');

  return (
    <MapsCase
      spec={mapsCases['F-03-001']}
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
                    initialCamera={{ coordinates: BEIJING, zoom: 13 }}
                    markers={effectiveMarkers}
                    onMapReady={() => setReady(true)}
                    onMapError={event => setMapError(event.message)}
                    onMarkerClick={marker => setLastClicked(`${String(marker.id)} (${marker.title ?? '无标题'})`)}
                  />
                )
              : <Text style={styles.placeholder}>HarmonyMaps 命名空间不可用</Text>}
          </View>
          <DataRow label="标记数量 / 图标" value={`${effectiveMarkers.length} 个 · ${iconStatus}`} />
          <DataRow label="selectMarker 状态" value={selectStatus} />
          <DataRow label="最近 onMarkerClick" value={lastClicked} />
          <ActionRow>
            <ActionButton
              label="选中故宫 (zoom=16)"
              onPress={() => void selectById('palace', { zoom: 16, moveCamera: true })}
            />
            <ActionButton
              label="选中景山 (不移动)"
              tone="secondary"
              onPress={() => void selectById('tower', { moveCamera: false })}
            />
            <ActionButton
              label="取消选中"
              tone="secondary"
              onPress={() => void selectById()}
            />
          </ActionRow>
          <ActionRow>
            <ActionButton label="加载自定义图标" tone="secondary" onPress={() => void applyCustomIcon()} />
            <ActionButton label="恢复默认图标" tone="secondary" onPress={clearCustomIcon} />
            <ActionButton
              label={hasExtra ? '删除天坛标记' : '新增天坛标记'}
              tone="secondary"
              onPress={toggleExtraMarker}
            />
            <ActionButton label="更新故宫标题" tone="secondary" onPress={updatePalaceTitle} />
          </ActionRow>
          <Note>
            无弹窗标记设置了 showCallout=false；北海标记开启了 draggable=true；自定义图标基于 expo-image 的 ImageRef 转为原生 PixelMap。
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
