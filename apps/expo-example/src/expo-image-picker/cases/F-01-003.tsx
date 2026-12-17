import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { describePermission } from '../pickerChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'status、granted、canAskAgain、expires 字段一致，若返回访问级别则显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    return describePermission(await ImagePicker.requestCameraPermissionsAsync());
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
          <Text style={styles.text}>{'1. 点击「请求相机权限」，有弹窗时选择允许或拒绝。'}</Text>
          <Text style={styles.text}>
            {'2. 回到页面，读取 Result 的 status、granted 和 canAskAgain。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 允许时 status=granted、granted=true；拒绝时 granted=false。'}
          </Text>
          <Text style={styles.text}>
            {'• 若已授权或系统不再询问，可以不出现弹窗，但仍应返回当前权限。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求相机权限">
        <ActionButton
          label="请求相机权限"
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
