import { StyleSheet, Text, View } from 'react-native';
import { requestPermissionsAsync } from 'expo-maps';
import { checkPermission } from '../checkPermission';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'status 为 granted、denied 或 undetermined，granted 与 status 一致，canAskAgain 为布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkPermission(await requestPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'在装有地图模块且声明定位权限的真机上执行。系统可能已保存授权结果。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「请求地图定位权限」。'}</Text>
          <Text style={styles.text}>
            {'2. 有系统授权提示时选择允许或拒绝，对照 Result 的状态。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'单独请求地图定位权限'}>
        <ActionButton
          label={'请求地图定位权限'}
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
