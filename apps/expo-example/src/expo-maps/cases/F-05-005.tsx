import { StyleSheet, Text, View } from 'react-native';
import { AppleMaps } from 'expo-maps';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';

const initial = { latitude: 37.7749, longitude: -122.4194 };
const destination = { latitude: 37.7955, longitude: -122.3937 };
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '支持该坐标街景时可打开 Look Around。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<AppleMaps.MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const supported = Platform.OS === 'ios';

  async function verify() {
    if (!supported) {
      throw new CaseConditionError(
        `该 API 为 iOS 平台特有（Apple MapKit Look Around 街景），当前平台（${Platform.OS}）不适用。`
      );
    }
    if (!ref.current || !mapReady) throw new CaseConditionError('地图尚未就绪。');
    try {
      await ref.current.openLookAroundAsync(destination);
    } catch (error) {
      const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (/SceneUnavailableAtLocationException|Look Around is unavailable/i.test(msg)) {
        throw new CaseConditionError(
          '当前设备或位置暂不可用 Apple Look Around 街景数据（SceneUnavailableAtLocationException），请在支持街景覆盖的 iOS 真机环境复核。'
        );
      }
      throw error;
    }
    return 'openLookAroundAsync() 已调用，请观察街景界面。';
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
          <Text style={styles.text}>{'1. 点击「打开街景」。'}</Text>
          <Text style={styles.text}>{'2. 观察系统街景界面；可关闭界面后返回本页。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'打开 Apple Look Around'}>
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
          label={'打开街景'}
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
