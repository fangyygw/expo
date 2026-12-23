import { cameraAvailable } from '../../validation/systemChecks';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'Web / HarmonyOS 返回布尔值（有可用相机时为 true）；Android / iOS 上游未实现此方法，显示「条件不满足」。';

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
          <Text style={styles.text}>
            {'isAvailableAsync 在上游 Expo SDK 57 中为 Web 专用接口，HarmonyOS 额外提供了原生适配；Android / iOS 上游未实现。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「查询相机可用性」。'}</Text>
          <Text style={styles.text}>
            {'2. Web / HarmonyOS 核对布尔返回值；Android / iOS 核对显示「条件不满足」及说明。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• Web / HarmonyOS 有可用相机时返回 true，无相机时返回 false。'}</Text>
          <Text style={styles.text}>{'• Android / iOS 明确提示上游未实现并显示「条件不满足」，不打开相机界面。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'检查相机可用性（Web / HarmonyOS）'}>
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
