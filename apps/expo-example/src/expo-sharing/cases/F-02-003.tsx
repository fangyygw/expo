import { StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { rethrowMissingAppGroup } from '../sharingFixtures';

const expected = '原始与解析后的待处理列表都清空。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    let before: number;
    let left: Sharing.SharePayload[];
    let resolved: Sharing.ResolvedSharePayload[];
    try {
      before = Sharing.getSharedPayloads().length;
      if (!before) throw new CaseConditionError('请先接收测试样本再验证清除。');
      Sharing.clearSharedPayloads();
      left = Sharing.getSharedPayloads();
      resolved = await Sharing.getResolvedSharedPayloadsAsync();
    } catch (error) {
      rethrowMissingAppGroup(error);
      throw error;
    }
    if (left.length || resolved.length) throw new Error('仍有待处理分享。');
    return `已清除 ${before} 条应用内待处理记录。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'先确认应用内只有测试分享。清除会移除待处理记录，部分平台也会删除对应缓存副本。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 先只向本应用发送一条测试分享，并用读取用例确认有记录。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「清除应用内测试分享」，等程序读取两个结果列表。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 清除后原始和已解析的列表都为空。'}</Text>
          <Text style={styles.text}>{'• 没有收到测试分享时显示条件不满足。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="清除已接收的测试分享">
        <ActionButton
          label="清除应用内测试分享"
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
