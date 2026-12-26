import * as TrackingTransparency from 'expo-tracking-transparency';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'isAvailable() 返回 boolean，PermissionStatus 枚举完整，getTrackingPermissionsAsync() 中 status / granted / canAskAgain 一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const available = TrackingTransparency.isAvailable();
    assertResult(typeof available === 'boolean', 'isAvailable() 未返回布尔值。');
    const statuses = Object.values(TrackingTransparency.PermissionStatus);
    assertResult(
      statuses.includes(TrackingTransparency.PermissionStatus.GRANTED) &&
        statuses.includes(TrackingTransparency.PermissionStatus.DENIED) &&
        statuses.includes(TrackingTransparency.PermissionStatus.UNDETERMINED),
      'PermissionStatus 枚举不完整。'
    );
    const perm = await TrackingTransparency.getTrackingPermissionsAsync();
    assertResult(
      statuses.includes(perm.status),
      `未知权限状态：${String(perm.status)}`
    );
    assertResult(
      perm.granted === (perm.status === TrackingTransparency.PermissionStatus.GRANTED),
      'granted 与 status 不一致。'
    );
    assertResult(typeof perm.canAskAgain === 'boolean', 'canAskAgain 不是布尔值。');
    return [
      `platform=${Platform.OS}`,
      `isAvailable()=${String(available)}`,
      `status=${perm.status}, granted=${String(perm.granted)}, canAskAgain=${String(perm.canAskAgain)}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用，仅查询状态不弹出系统权限弹窗。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询跟踪权限状态」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 中的可用性、status、granted 与 canAskAgain。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询可用性与跟踪权限状态">
        <ActionButton
          label="查询跟踪权限状态"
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
