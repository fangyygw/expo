import { CameraView } from 'expo-camera';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '收到 type=qr 的回调且 data 非空。 取消时显示未收到回调，结束后移除监听。';

export default function CameraCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!CameraView.isModernBarcodeScannerAvailable)
      throw new CaseConditionError('系统未声明现代条码扫描能力。');
    let onScan: ((hit: { type: string; data: string }) => void) | undefined;
    const received = new Promise<{ type: string; data: string }>((resolve) => {
      onScan = resolve;
    });
    const subscription = CameraView.onModernBarcodeScanned(({ type, data }) => {
      if (type === 'qr' && data) onScan?.({ type, data });
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await CameraView.launchScanner({ barcodeTypes: ['qr'] });
      const hit = await Promise.race([
        received,
        new Promise<undefined>((resolve) => {
          timer = setTimeout(resolve, 1500);
        }),
      ]);
      if (!hit) throw new CaseConditionError('未收到有效 QR 回调，请扫码后返回。');
      return `已收到扫码回调 · 类型：${hit.type}，内容：${hit.data}`;
    } finally {
      clearTimeout(timer);
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用支持独立扫码器的设备，准备可扫描的测试二维码。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「注册回调并扫码」。'}</Text>
          <Text style={styles.text}>{'2. 用系统扫码器识别测试二维码，返回后查看 Result。'}</Text>
          <Text style={styles.text}>{'3. 如只取消未扫码，重新打开并实际扫描一次。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 收到 type=qr 的回调且 data 非空。'}</Text>
          <Text style={styles.text}>{'• 取消时显示未收到回调，结束后移除监听。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'监听独立扫码回调'}>
        <ActionButton
          label={'注册回调并扫码'}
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
