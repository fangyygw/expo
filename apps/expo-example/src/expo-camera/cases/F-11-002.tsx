import { useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { TestCamera, requirePreview } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';

const expected =
  '取景器显示实际画面，权限和异常状态可见。 识别二维码时计数增加，关闭扫码后不再累计。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const [permission, request] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [zoom, setZoom] = useState(0);
  const [torch, setTorch] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [scan, setScan] = useState(false);
  const [count, setCount] = useState(0);
  const [barcodeType, setBarcodeType] = useState('未收到');
  const options = {
    facing,
    zoom,
    enableTorch: facing === 'back' && torch,
    mirror,
    barcodeScannerSettings: { barcodeTypes: ['qr' as const] },
    onBarcodeScanned: scan
      ? ({ type }: { type: string }) => {
          setBarcodeType(type);
          setCount((n) => n + 1);
        }
      : undefined,
  };
  async function verify() {
    if (!ready) throw new CaseConditionError('请先观察已就绪的取景画面。');
    return `位置：${facing}；缩放：${zoom}；扫描次数：${count}；最新类型：${barcodeType}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用真机，准备测试二维码。开启手电筒前请避免直照他人。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 授予权限并打开预览。'}</Text>
          <Text style={styles.text}>
            {'2. 切换摄像头、缩放和镜像，检查画面变化。使用后置摄像头时可切换手电筒。'}
          </Text>
          <Text style={styles.text}>
            {'3. 开启实时扫码，把测试二维码对准画面，核对事件次数和类型。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 取景器显示实际画面，权限和异常状态可见。'}</Text>
          <Text style={styles.text}>{'• 识别二维码时计数增加，关闭扫码后不再累计。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'取景器属性与实时扫码'}>
        <TestCamera
          camera={camera}
          permission={permission}
          request={request}
          visible={visible}
          setVisible={setVisible}
          ready={ready}
          setReady={setReady}
          busy={state.phase === 'running'}
          options={options}
        />
        <ActionRow>
          <ActionButton
            label="切换摄像头"
            disabled={!visible}
            onPress={() => {
              setReady(false);
              setFacing(facing === 'back' ? 'front' : 'back');
            }}
          />
          <ActionButton
            label={zoom ? '还原缩放' : '放大预览'}
            disabled={!ready}
            onPress={() => setZoom(zoom ? 0 : 0.35)}
          />
          <ActionButton
            label={torch ? '关闭手电筒' : '打开手电筒'}
            disabled={!ready || facing !== 'back'}
            onPress={() => setTorch(!torch)}
          />
          <ActionButton
            label={mirror ? '关闭镜像' : '开启镜像'}
            disabled={!ready}
            onPress={() => setMirror(!mirror)}
          />
          <ActionButton
            label={scan ? '关闭实时扫码' : '开启实时扫码'}
            disabled={!ready}
            onPress={() => setScan(!scan)}
          />
        </ActionRow>
        <DataRow label="识别次数与类型" value={count + ' · ' + barcodeType} />
        <ActionButton
          label={'人工确认预览'}
          disabled={state.phase === 'running' || !ready}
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
