import { StyleSheet, Text, View } from 'react-native';
import { GoogleMaps } from 'expo-maps';
import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { SHANGHAI, hasAndroidGoogleMapsApiKey } from '../helpers';
const LUJIAZUI = { latitude: 31.2397, longitude: 121.5055 };
const initial = SHANGHAI;
const destination = LUJIAZUI;
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel, palette, DataRow } from '../../ui';

const expected = '测试点显示选中效果，页面可以继续操作。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const ref = useRef<GoogleMaps.MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const supported = Platform.OS === 'android' || String(Platform.OS) === 'harmony';
  const canRenderGoogleMaps = hasAndroidGoogleMapsApiKey();

  async function verify() {
    if (!supported) throw new CaseConditionError('此命令需要 Android 或鸿蒙地图实现。');
    if (!canRenderGoogleMaps) {
      throw new CaseConditionError(
        '当前 Android 宿主未配置 Google Maps API Key（com.google.android.geo.API_KEY），挂载 GoogleMaps.View 会触发 GMS SDK IllegalStateException 原生崩溃；请在 app.json 配置 android.config.googleMaps.apiKey 后重编测试。'
      );
    }
    if (!ref.current || !mapReady) {
      throw new CaseConditionError('地图尚未就绪，请等待地图初始化完成或检查设备是否支持 HMS Map Kit。');
    }
    await ref.current.selectMarker('sample', { zoom: 15, moveCamera: true });
    return 'selectMarker("sample", { zoom: 15, moveCamera: true }) 已调用，请观察地图标记选中状态。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'需要可加载的 Android Google Maps 或鸿蒙 Map Kit。确保地图已经显示。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「选中测试点」。'}</Text>
          <Text style={styles.text}>
            {'2. 观察测试点的选中状态；如果地图无法显示，先检查地图服务配置。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'GoogleMaps 选中标记'}>
        {supported && canRenderGoogleMaps ? (
          <GoogleMaps.View
            ref={ref}
            style={{ height: 240 }}
            cameraPosition={{ coordinates: initial, zoom: 12 }}
            onMapLoaded={() => setMapReady(true)}
            onCameraMove={() => setMapReady(true)}
            markers={[{ id: 'sample', coordinates: destination, title: '测试点' }]}
          />
        ) : supported ? (
          <Note>
            当前 Android 宿主未配置 Google Maps API Key（com.google.android.geo.API_KEY），为避免 GMS Maps SDK 原生崩溃已跳过视图挂载。
          </Note>
        ) : null}
        <DataRow
          label="地图状态"
          value={supported ? (mapReady ? '已就绪' : '等待加载') : '当前平台不支持'}
        />
        <ActionButton
          label={'选中测试点'}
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
