import { StyleSheet, Text, View } from 'react-native';
import * as API from 'expo-cellular';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'status 为合法枚举，granted 与 status 一致，canAskAgain 为布尔值。';

function checkPermission(value: {
  status: string;
  granted: boolean;
  canAskAgain: boolean;
  expires: string | number;
}) {
  assertResult(
    ['granted', 'denied', 'undetermined'].includes(value.status) &&
      value.granted === (value.status === 'granted') &&
      typeof value.canAskAgain === 'boolean',
    '权限字段不符合约定：' + JSON.stringify(value)
  );
  return `status=${value.status}，granted=${value.granted}，canAskAgain=${value.canAskAgain}，expires=${value.expires}`;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [permission, request, refresh] = API.usePermissions();

  async function verifyRefresh() {
    const value = await refresh();
    return `getPermission → ${checkPermission(value)}`;
  }

  async function verifyRequest() {
    const value = await request();
    return `requestPermission → ${checkPermission(value)}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'支持 iOS / Android / HarmonyOS。Hook 状态与 getPermission() / requestPermission() 返回结果保持一致。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「刷新电话状态权限 Hook」，核对「Hook 当前状态」与 Result。'}</Text>
          <Text style={styles.text}>{'2. 点击「请求权限」，确认 Hook 返回的请求函数同样正常更新状态。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="刷新电话状态权限 Hook">
        <DataRow label="Hook 当前状态" value={permission?.status ?? '未初始化（点击下方按钮触发）'} />
        <ActionRow>
          <ActionButton
            label="刷新电话状态权限 Hook"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifyRefresh)}
          />
          <ActionButton
            label="请求权限"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifyRequest)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
