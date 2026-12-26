import * as TrackingTransparency from 'expo-tracking-transparency';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'useTrackingPermissions() 返回元组 [status, requestPermission, getPermission]，其状态与 getTrackingPermissionsAsync() 一致。';

export default function TestCase() {
  const [permission, requestPermission, getPermission] =
    TrackingTransparency.useTrackingPermissions({ get: true, request: false });
  const { state, run } = useCaseResult();

  async function verify() {
    assertResult(typeof requestPermission === 'function', 'requestPermission 不是函数。');
    assertResult(typeof getPermission === 'function', 'getPermission 不是函数。');
    const latest = await TrackingTransparency.getTrackingPermissionsAsync();
    const hookStatus = permission ? permission.status : 'loading';
    if (permission) {
      assertResult(
        permission.status === latest.status && permission.granted === latest.granted,
        `Hook 状态（${permission.status}）与直接查询（${latest.status}）不一致。`
      );
    }
    return `hookStatus=${hookStatus}\ngetTrackingPermissionsAsync=${latest.status} (granted=${String(latest.granted)})`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用，进入页面后 Hook 会自动读取当前跟踪授权状态。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 观察上方实时 Hook 状态值。'}</Text>
          <Text style={styles.text}>{'2. 点击「核对 Hook 与异步查询」，查看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="验证 useTrackingPermissions Hook">
        <DataRow label="Hook 当前状态" value={permission ? permission.status : '读取中…'} />
        <ActionButton
          label="核对 Hook 与异步查询"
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
