import { StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { rethrowMissingAppGroup } from '../sharingFixtures';

const expected = '回显记录数量、分享类型及 MIME 类型。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    let items: Sharing.SharePayload[];
    try {
      items = Sharing.getSharedPayloads();
    } catch (error) {
      rethrowMissingAppGroup(error);
      throw error;
    }
    if (!Array.isArray(items)) throw new Error('分享数据未返回数组。');
    if (!items.length) throw new CaseConditionError('暂无数据。请先从其他应用分享测试图片。');
    if (items.some((item) => !item.shareType || typeof item.value !== 'string'))
      throw new Error('原始分享数据字段异常。');
    return items
      .map((item, i) => `${i + 1}. ${item.shareType} · ${item.mimeType ?? '无 MIME'}`)
      .join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用需注册为系统分享目标。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在支持接收入站分享的宿主上，从文件应用把一张测试图分享到本应用。'}
          </Text>
          <Text style={styles.text}>
            {'2. 回来后点「读取入站分享记录」，检查数量、类型和 MIME。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 至少返回一条测试记录，类型和 MIME 与样本对应。'}</Text>
          <Text style={styles.text}>
            {'• 应用不在分享目标列表或没有数据时，先检查宿主配置，不把空结果判为通过。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取入站分享原始数据">
        <ActionButton
          label="读取入站分享记录"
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
