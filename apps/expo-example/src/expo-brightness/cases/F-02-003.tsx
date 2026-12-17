import { StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { permissionSummary } from '../brightnessChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'Hook 返回权限状态，显式查询与请求均可回显。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [permission, request, query] = Brightness.usePermissions();
  async function verify() {
    return permissionSummary(await query());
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
          <Text style={styles.text}>
            {'1. 点击「调用 Hook 查询方法」，并对照「Hook 当前状态」和 Result。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「请求权限」，若有系统提示，处理后返回查看状态。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 查询和请求都返回可识别的权限状态。'}</Text>
          <Text style={styles.text}>{'• 授权发生变化时，Hook 当前状态随之更新。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="亮度权限 Hook">
        <ActionButton
          label="调用 Hook 查询方法"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="请求权限"
          disabled={state.phase === 'running'}
          onPress={() => void run(async () => permissionSummary(await request()))}
        />
        <DataRow label="Hook 当前状态" value={permission?.status ?? '读取中'} />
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
