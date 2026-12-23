import { Asset } from 'expo-asset';
import { scanFromURLAsync } from 'expo-camera';
import { Image } from 'expo-image';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  '至少读取一个 type=qr 的结果，内容为 expo-camera-demo。 本例读取图片文件，不打开实时取景。';

export default function CameraCase() {
  const { state, run } = useCaseResult();
  const qr = require('../../../assets/image/camera-demo-qr.png');
  async function verify() {
    const asset = await Asset.fromModule(qr).downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    if (!uri) throw new Error('测试二维码未返回 URI。');
    const results = await scanFromURLAsync(uri, ['qr']);
    // The Android image scanner serializes ML Kit's FORMAT_QR_CODE as an integer.
    const matched = results.find(
      (item) =>
        (item.type === 'qr' || (Platform.OS === 'android' && Number(item.type) === 256)) &&
        item.data === 'expo-camera-demo'
    );
    if (!matched) throw new Error('未识别到固定测试二维码，返回数量：' + results.length);
    return `类型：${matched.type}；内容：${matched.data}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'应用已打包 camera-demo-qr.png。官网下载示例方法接受图像 URI。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 先确认「测试二维码」区域显示图案。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「识别内置二维码」，页面下载内置素材并传入其本地 URI。'}
          </Text>
          <Text style={styles.text}>{'3. 在 Result 核对二维码类型和固定样本内容。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 至少读取一个 type=qr 的结果，内容为 expo-camera-demo。'}
          </Text>
          <Text style={styles.text}>{'• 本例读取图片文件，不打开实时取景。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'识别内置二维码'}>
        <DataRow label="测试二维码" value="expo-camera-demo" />
        <Image source={qr} contentFit="contain" style={{ height: 180 }} />
        <ActionButton
          label={'识别内置二维码'}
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
