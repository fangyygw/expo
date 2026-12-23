import { cameraAvailable } from '../../validation/systemChecks';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '有可用相机时返回 true，无相机时可返回 false。 只查询硬件能力，不打开相机界面。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const available = await cameraAvailable();
    if (typeof available !== 'boolean') throw new Error('没有返回布尔值。');
    return '相机可用：' + available;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用带相机的鸿蒙真机或 Web 设备。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询相机可用性」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result 中的相机可用状态。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 有可用相机时返回 true，无相机时可返回 false。'}</Text>
          <Text style={styles.text}>{'• 只查询硬件能力，不打开相机界面。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查相机可用性'}>
        <ActionButton
          label={'查询相机可用性'}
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
