import { StyleSheet, Text, View } from 'react-native';
import { AppleMaps } from 'expo-maps';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';

const initial = { latitude: 37.7749, longitude: -122.4194 };
const destination = { latitude: 37.7955, longitude: -122.3937 };
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '地图移动到传入坐标，缩放改变，手势仍可用。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<AppleMaps.MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const supported = Platform.OS === 'ios';

  async function verify() {
    if (!supported) {
      throw new CaseConditionError(
        `该 API 为 iOS 平台特有（Apple MapKit），当前平台（${Platform.OS}）不适用；Android / HarmonyOS 请使用 GoogleMaps.View（或 HarmonyOS 使用 HarmonyMaps.View）的 setCameraPosition。`
      );
    }
    if (!ref.current || !mapReady) throw new CaseConditionError('地图尚未就绪。');
    ref.current.setCameraPosition({ coordinates: destination, zoom: 15 });
    return 'setCameraPosition() 已调用，请观察地图显示。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'需要 iOS 真机与可加载的 Apple 地图。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「移动相机到目标」。'}</Text>
          <Text style={styles.text}>{'2. 核对地图从初始点移动到新的坐标并变为 zoom 15。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'AppleMaps 移动地图相机'}>
        {supported && (
          <AppleMaps.View
            ref={ref}
            style={{ height: 240 }}
            cameraPosition={{ coordinates: initial, zoom: 12 }}
            onCameraMove={() => setMapReady(true)}
          />
        )}
        <DataRow
          label="地图状态"
          value={supported ? (mapReady ? '已就绪' : '等待加载') : '当前平台不支持'}
        />
        <ActionButton
          label={'移动相机到目标'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual
          ready={mapReady && state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
