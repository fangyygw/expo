import { Camera } from 'expo-camera';
import { formatPermission } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '已许可时 status=granted 且 granted=true；未授权时 granted=false。 查询权限不会主动弹出授权提示。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return formatPermission(await Camera.getMicrophonePermissionsAsync());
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
          <Text style={styles.text}>{'1. 点击「查询麦克风权限」，记录 Result 的权限字段。'}</Text>
          <Text style={styles.text}>{'2. 与系统应用权限页比较，改变授权后回来复测。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 已许可时 status=granted 且 granted=true；未授权时 granted=false。'}
          </Text>
          <Text style={styles.text}>{'• 查询权限不会主动弹出授权提示。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'查询麦克风权限'}>
        <ActionButton
          label={'查询麦克风权限'}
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
