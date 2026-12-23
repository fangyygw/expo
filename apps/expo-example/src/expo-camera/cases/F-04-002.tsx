import { CameraView } from 'expo-camera';
import { Platform } from 'react-native';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'iOS 扫码界面打开后自动关闭；Android / HarmonyOS 平台直接显示「条件不满足」。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        'dismissScanner() 为 iOS 平台特有 API（Android 与 HarmonyOS 的系统扫码页在识别或取消后自动关闭，不支持主动关闭），当前平台不适用。'
      );
    }
    if (!CameraView.isModernBarcodeScannerAvailable)
      throw new CaseConditionError('系统未声明现代条码扫描能力。');
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const close = new Promise<void>((resolve, reject) => {
        timer = setTimeout(() => void CameraView.dismissScanner().then(resolve, reject), 2000);
      });
      await Promise.all([CameraView.launchScanner({ barcodeTypes: ['qr'] }), close]);
      return '已调用关闭扫描器，请确认已返回。';
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS 设备支持 DataScannerViewController；Android / HarmonyOS 系统扫码页均在识别或取消后自动关闭。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「打开并在约 2 秒后关闭」，不要扫描实际二维码。'}
          </Text>
          <Text style={styles.text}>
            {'2. iOS 上观察扫码页 2 秒后自动返回；Android / HarmonyOS 上核对 Result 显示「条件不满足」。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• iOS 扫码界面打开后自动关闭。'}</Text>
          <Text style={styles.text}>{'• Android / HarmonyOS 显示「条件不满足」，说明系统扫码页自动关闭。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'关闭系统扫码器'}>
        <ActionButton
          label={'打开并在约 2 秒后关闭'}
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
