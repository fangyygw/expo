import { StyleSheet, Text, View } from 'react-native';
import { isPictureInPictureSupported } from 'expo-video';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '结果为 true 或 false。画中画实际显示需由播放器场景进一步点测。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const supported = isPictureInPictureSupported();
    assertResult(typeof supported === 'boolean', '返回值不是布尔值');
    return '设备画中画支持：' + String(supported);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用已安装视频模块的测试设备。此用例查询当前设备的支持标记。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询画中画能力」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Result 的布尔值。true 表示设备声明支持，false 表示当前设备未提供。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'查询画中画支持'}>
        <ActionButton
          label={'查询画中画能力'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
