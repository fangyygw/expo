import { CameraView } from 'expo-camera';
import { Platform } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'iOS 返回一个或多个有效视频编码标识；HarmonyOS 平台直接显示「条件不满足」。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        'getAvailableVideoCodecsAsync 为 iOS 平台特有 API（用于查询 AVFoundation 录像编码），HarmonyOS 不适用。'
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
            {'该 API 在 Expo SDK 57 文档中标注为 iOS 平台特有（返回 Apple VideoCodec 列表）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取编码列表」。'}</Text>
          <Text style={styles.text}>
            {'2. 在 HarmonyOS 上核对 Result 显示「条件不满足」及平台说明；在 iOS 上核对编码列表。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• HarmonyOS 上明确显示「条件不满足」，不崩溃、不误判 PASS。'}</Text>
          <Text style={styles.text}>{'• iOS 上返回一个或多个有效编码标识。'}</Text>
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
