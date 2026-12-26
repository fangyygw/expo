import { StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { permissionSummary } from '../brightnessChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回一致的 status、granted、canAskAgain 和 expires。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return permissionSummary(await Brightness.getPermissionsAsync());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用真机，保持 Demo 在前台。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询系统亮度写入权限」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对 status、granted 和 canAskAgain，并记录是否满足系统写入用例的前置条件。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• status=granted 时 granted=true；未授权时 granted=false。'}
          </Text>
          <Text style={styles.text}>
            {'• 查询不会修改亮度；iOS 返回当前授权，Android / HarmonyOS 无写入权限时可能返回 denied 且 canAskAgain=false。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="查询系统亮度写入权限">
        <ActionButton
          label="查询系统亮度写入权限"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
