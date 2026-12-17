import { CameraView } from 'expo-camera';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  '系统打开扫码界面并可返回。 是否真正看到界面需人工核对，无该能力时显示条件不满足。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!CameraView.isModernBarcodeScannerAvailable)
      throw new CaseConditionError('系统未声明现代条码扫描能力。');
    await CameraView.launchScanner({ barcodeTypes: ['qr'] });
    return '已调用系统扫码器，请确认是否看到扫码界面。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用支持独立扫码器的设备，准备一张测试 QR 图。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「打开系统扫码器」。'}</Text>
          <Text style={styles.text}>
            {'2. 看到系统扫码界面后扫描测试二维码，或点击取消回到 Demo。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 系统打开扫码界面并可返回。'}</Text>
          <Text style={styles.text}>
            {'• 是否真正看到界面需人工核对，无该能力时显示条件不满足。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'打开系统扫码器'}>
        <ActionButton
          label={'打开系统扫码器'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
