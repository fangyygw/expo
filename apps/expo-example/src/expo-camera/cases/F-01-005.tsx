import { Camera } from 'expo-camera';
import { formatPermission } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '允许后 status=granted 且 granted=true；未授权时 granted=false。 已经授权或不可再次请求时可能不弹窗，结果仍应反映实际权限。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return formatPermission(await Camera.requestMicrophonePermissionsAsync());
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
            {'1. 点击「请求麦克风权限」，如出现系统弹窗，选择允许或拒绝。'}
          </Text>
          <Text style={styles.text}>
            {'2. 回到用例页面，查看 Result 的 status、granted 和 canAskAgain。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 允许后 status=granted 且 granted=true；未授权时 granted=false。'}
          </Text>
          <Text style={styles.text}>
            {'• 已经授权或不可再次请求时可能不弹窗，结果仍应反映实际权限。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'请求麦克风权限'}>
        <ActionButton
          label={'请求麦克风权限'}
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
