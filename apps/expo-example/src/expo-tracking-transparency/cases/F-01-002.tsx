import * as TrackingTransparency from 'expo-tracking-transparency';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'requestTrackingPermissionsAsync() 返回一致的授权状态；getAdvertisingId() 返回 string 或 null（未授权时为 null，且不展示真实广告 ID 全文）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const perm = await TrackingTransparency.requestTrackingPermissionsAsync();
    assertResult(
      perm.granted === (perm.status === TrackingTransparency.PermissionStatus.GRANTED),
      '授权返回中 granted 与 status 不一致。'
    );
    let adId: string | null;
    try {
      adId = TrackingTransparency.getAdvertisingId();
    } catch (error) {
      const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (Platform.OS === 'android' && /Connection failure|IOException|GooglePlayServices/i.test(msg)) {
        throw new CaseConditionError(
          `当前 Android 设备无法连接 Google Play 服务读取广告标识：${msg}`
        );
      }
      throw error;
    }
    assertResult(adId === null || typeof adId === 'string', 'getAdvertisingId() 返回类型异常。');
    assertResult(
      adId !== '00000000-0000-0000-0000-000000000000',
      '全零广告 ID 应归一化为 null。'
    );
    if (!perm.granted) {
      assertResult(adId === null, '未授权时 getAdvertisingId() 应返回 null。');
    }
    return [
      `platform=${Platform.OS}`,
      `permission=${perm.status} (granted=${String(perm.granted)}, canAskAgain=${String(perm.canAskAgain)})`,
      `advertisingId=${adId === null ? 'null' : `已取得（长度=${adId.length}，已脱敏）`}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；iOS 与 HarmonyOS 首次调用会弹出系统跟踪授权弹窗。结果不会显示广告 ID 原文。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「请求跟踪授权并检查标识」。'}</Text>
          <Text style={styles.text}>{'2. 若出现系统授权弹窗请选择允许或拒绝，观察 Result 输出。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求跟踪授权与读取广告标识">
        <ActionButton
          label="请求跟踪授权并检查标识"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
