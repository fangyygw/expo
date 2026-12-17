import { StyleSheet, Text, View } from 'react-native';
import * as Brightness from 'expo-brightness';
import { permissionSummary } from '../brightnessChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回权限信息；当前鸿蒙桥仅查询已授予的能力。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return permissionSummary(await Brightness.requestPermissionsAsync());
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
          <Text style={styles.text}>{'1. 点击「请求系统亮度写入权限」，观察系统是否弹窗。'}</Text>
          <Text style={styles.text}>{'2. 返回后读取 status、granted 和 canAskAgain。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 权限字段应相互一致。'}</Text>
          <Text style={styles.text}>
            {'• 鸿蒙普通宿主通常只回报当前写入能力，可能没有授权弹窗。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求系统亮度写入权限">
        <ActionButton
          label="请求系统亮度写入权限"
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
