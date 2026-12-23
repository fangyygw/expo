import { useEffect, useRef, useState } from 'react';
import { useCameraPermissions, type CameraView } from 'expo-camera';
import { Image } from 'expo-image';
import { TestCamera, inspectImage, removeCameraOutput, requirePreview } from '../cameraCases';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, palette } from '../../ui';

const expected =
  '取景器显示实际画面，切换摄像头后其他按钮仍可点击。前置关闭/开启镜像拍摄的对比照应呈左右翻转关系。';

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
  const [shots, setShots] = useState<{ normal?: string; mirrored?: string }>({});
  const [capturingMirror, setCapturingMirror] = useState(false);
  const [mirrorError, setMirrorError] = useState('');
  const shotsRef = useRef<{ normal?: string; mirrored?: string }>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      removeCameraOutput(shotsRef.current.normal);
      removeCameraOutput(shotsRef.current.mirrored);
      shotsRef.current = {};
    };
  }, []);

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

  async function captureMirrorSample() {
    setMirrorError('');
    setCapturingMirror(true);
    const key = mirror ? 'mirrored' : 'normal';
    try {
      const pic = inspectImage(await requirePreview(camera, ready).takePictureAsync({ quality: 0.7 }));
      if (!mountedRef.current) {
        removeCameraOutput(pic.uri);
        return;
      }
      const prev = shotsRef.current[key];
      if (prev && prev !== pic.uri) {
        removeCameraOutput(prev);
      }
      shotsRef.current = { ...shotsRef.current, [key]: pic.uri };
      setShots({ ...shotsRef.current });
    } catch (error) {
      if (mountedRef.current) {
        setMirrorError(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (mountedRef.current) {
        setCapturingMirror(false);
      }
    }
  }

  async function verify() {
    if (!ready) throw new CaseConditionError('请先观察已就绪的取景画面。');
    return `位置：${facing}；缩放：${zoom}；前置成片镜像：${facing === 'front' ? (mirror ? '开启' : '关闭') : '仅前置生效'}；扫描次数：${count}；最新类型：${barcodeType}`;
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
            {'2. 切换前后摄像头与缩放（后置可开手电筒），确认切换后其他按钮仍可正常点击。'}
          </Text>
          <Text style={styles.text}>
            {'3. 切到前置摄像头后，分别在关闭/开启镜像状态下点击「拍摄前置对比照」，对比下方两张成片的左右方向。'}
          </Text>
          <Text style={styles.text}>
            {'4. 开启实时扫码，把测试二维码对准画面，核对事件次数和类型。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 取景器显示实际画面，切换摄像头后按钮不卡死。'}</Text>
          <Text style={styles.text}>{'• 前置摄像头关闭/开启镜像拍出的成片左右方向相反。'}</Text>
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
          busy={state.phase === 'running' || capturingMirror}
          options={options}
        />
        <Note>
          mirror 属性在三端均仅控制「前置摄像头」拍摄/录制导出的成片是否左右镜像，不会翻转实时取景画面；切到前置后分别在关闭/开启镜像下点击「拍摄前置对比照」即可对比左右方向。
        </Note>
        <ActionRow>
          <ActionButton
            label="切换摄像头"
            disabled={!visible}
            onPress={() => {
              const next = facing === 'back' ? 'front' : 'back';
              if (next === 'front') setTorch(false);
              setFacing(next);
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
            disabled={!ready || facing !== 'front'}
            onPress={() => setMirror(!mirror)}
          />
          <ActionButton
            label={capturingMirror ? '拍摄中...' : '拍摄前置对比照'}
            disabled={!ready || facing !== 'front' || capturingMirror || state.phase === 'running'}
            onPress={() => void captureMirrorSample()}
          />
          <ActionButton
            label={scan ? '关闭实时扫码' : '开启实时扫码'}
            disabled={!ready}
            onPress={() => setScan(!scan)}
          />
        </ActionRow>
        <DataRow
          label="当前摄像头 / 缩放 / 前置成片镜像"
          value={`${facing} / ${zoom} / ${facing === 'front' ? (mirror ? '开启' : '关闭') : '仅前置生效'}`}
        />
        <DataRow label="识别次数与类型" value={count + ' · ' + barcodeType} />
        {!!mirrorError && <DataRow label="对比照错误" value={mirrorError} />}
        {(shots.normal || shots.mirrored) && (
          <View style={styles.compareRow}>
            <View style={styles.compareCol}>
              <Text style={styles.compareLabel}>前置 · 关闭镜像成片</Text>
              {shots.normal ? (
                <Image
                  key={shots.normal}
                  source={{ uri: shots.normal }}
                  contentFit="contain"
                  style={styles.compareImage}
                />
              ) : (
                <View style={styles.comparePlaceholder}>
                  <Text style={styles.compareHint}>待拍摄</Text>
                </View>
              )}
            </View>
            <View style={styles.compareCol}>
              <Text style={styles.compareLabel}>前置 · 开启镜像成片</Text>
              {shots.mirrored ? (
                <Image
                  key={shots.mirrored}
                  source={{ uri: shots.mirrored }}
                  contentFit="contain"
                  style={styles.compareImage}
                />
              ) : (
                <View style={styles.comparePlaceholder}>
                  <Text style={styles.compareHint}>待拍摄</Text>
                </View>
              )}
            </View>
          </View>
        )}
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
  compareRow: { flexDirection: 'row', gap: 10 },
  compareCol: { flex: 1, gap: 6 },
  compareLabel: { color: palette.text, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  compareImage: { height: 150, width: '100%', borderRadius: 8, backgroundColor: '#111827' },
  comparePlaceholder: {
    height: 150,
    width: '100%',
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareHint: { color: '#6B7280', fontSize: 12 },
});
