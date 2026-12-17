import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { describePermission } from '../pickerChecks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = 'status、granted、canAskAgain、expires 字段一致，若返回访问级别则显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [permission, request, query] = ImagePicker.useCameraPermissions();
  async function verify() {
    return describePermission(await query());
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
            {'1. 等待「Hook 当前状态」出现后，点「通过 Hook 查询」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 比较 Result 和当前状态，再点「通过 Hook 请求」并处理可能出现的弹窗。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 查询和请求都返回可识别的权限状态。'}</Text>
          <Text style={styles.text}>{'• 授权有变化时，「Hook 当前状态」与最后一次结果一致。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="相机权限 Hook">
        <ActionButton
          label="通过 Hook 查询"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="通过 Hook 请求"
          disabled={state.phase === 'running'}
          onPress={() => void run(async () => describePermission(await request()))}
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
