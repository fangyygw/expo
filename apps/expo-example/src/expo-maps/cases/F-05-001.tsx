import { StyleSheet, Text, View } from 'react-native';
import { getPermissionsAsync } from 'expo-maps';
import { checkPermission } from '../checkPermission';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'status 为 granted、denied 或 undetermined，granted 与 status 一致，canAskAgain 为布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkPermission(await getPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用装有地图模块的真机。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询地图定位权限」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的 status、granted 和 canAskAgain。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'单独查询地图定位权限'}>
        <ActionButton
          label={'查询地图定位权限'}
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
