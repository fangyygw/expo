import { CameraView } from 'expo-camera';
import { Platform } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '返回一个或多个有效编码标识。 鸿蒙目前回报 avc1，此值并非对设备支持全部编码的探测。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!['ios', 'harmony'].includes(String(Platform.OS)))
      throw new CaseConditionError('当前平台不提供编码列表。');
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
          <Text style={styles.text}>{'官网标注 iOS。鸿蒙原生桥额外提供 avc1 返回值。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取编码列表」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Result 的编码列表。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回一个或多个有效编码标识。'}</Text>
          <Text style={styles.text}>
            {'• 鸿蒙目前回报 avc1，此值并非对设备支持全部编码的探测。'}
          </Text>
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
