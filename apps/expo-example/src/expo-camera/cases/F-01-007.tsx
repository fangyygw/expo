import { useMicrophonePermissions } from 'expo-camera';
import { formatPermission } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected = '状态、是否授权及能否再次请求应一致。 权限变化后，Hook 状态随之更新。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request, query] = useMicrophonePermissions();
  async function verify() {
    return formatPermission(await query());
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用已声明麦克风权限的测试宿主。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 等待「当前授权状态」显示值后，点击「通过 Hook 查询」。'}
          </Text>
          <Text style={styles.text}>{'2. 点击「通过 Hook 请求」，处理可能出现的授权弹窗。'}</Text>
          <Text style={styles.text}>{'3. 回到页面比较「当前授权状态」和 Result。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 状态、是否授权及能否再次请求应一致。'}</Text>
          <Text style={styles.text}>{'• 权限变化后，Hook 状态随之更新。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'麦克风权限 Hook'}>
        <ActionButton
          label={'通过 Hook 查询'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="通过 Hook 请求"
          disabled={state.phase === 'running'}
          onPress={() => void run(async () => formatPermission(await request()))}
        />
        <DataRow label="当前授权状态" value={permission?.status ?? '查询中'} />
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
