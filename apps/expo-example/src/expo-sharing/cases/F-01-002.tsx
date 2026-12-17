import { StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { Asset } from 'expo-asset';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '面板显示内置 PNG；由真机观察确认。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (!(await Sharing.isAvailableAsync())) throw new CaseConditionError('系统分享服务不可用。');
    const asset = await Asset.fromModule(
      require('../../../assets/image/sample.png')
    ).downloadAsync();
    if (!asset.localUri) throw new Error('测试图片没有本地 URI。');
    await Sharing.shareAsync(asset.localUri, {
      mimeType: 'image/png',
      dialogTitle: 'Expo Demo 样本',
    });
    return '已调用分享，请确认系统面板显示测试图片。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在测试设备上使用内置图片或专门的入站分享样本。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「打开系统分享面板」，查看准备分享的图片。'}</Text>
          <Text style={styles.text}>
            {'2. 不必选择接收方，在系统面板点取消或返回，再看 Result 提示。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 系统面板出现，图像是内置 PNG。'}</Text>
          <Text style={styles.text}>{'• 取消后能返回用例；按钮调用成功后仍需人工确认面板。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="分享内置测试图片">
        <ActionButton
          label="打开系统分享面板"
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
