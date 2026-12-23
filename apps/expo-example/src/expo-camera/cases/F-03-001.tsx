import { CameraView } from 'expo-camera';
import { Platform } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const supportsVideoCodecs = Platform.OS === 'ios' || String(Platform.OS) === 'harmony';
const expected =
  'iOS / HarmonyOS 返回可用视频编码标识列表；Android 平台直接显示「条件不满足」。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!supportsVideoCodecs) {
      throw new CaseConditionError(
        'getAvailableVideoCodecsAsync 仅 iOS 与 HarmonyOS 提供实现，Android 平台不适用。'
      );
    }
    const codecs = await CameraView.getAvailableVideoCodecsAsync();
    if (!codecs.length || codecs.some((codec) => typeof codec !== 'string' || !codec))
      throw new Error('未返回有效编码列表。');
    return codecs.join('、');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS（AVFoundation）与 HarmonyOS 提供可用录像编码查询；Android 上游未实现此接口。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取编码列表」。'}</Text>
          <Text style={styles.text}>
            {'2. 在 iOS / HarmonyOS 上核对编码列表；在 Android 上核对 Result 显示「条件不满足」及说明。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• iOS / HarmonyOS 返回可用视频编码标识列表。'}</Text>
          <Text style={styles.text}>{'• Android 上明确显示「条件不满足」，不崩溃、不误判 PASS。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'查看录像编码'}>
        <ActionButton
          label={'读取编码列表'}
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
