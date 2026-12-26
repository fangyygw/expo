import { StyleSheet, Text, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { rethrowMissingAppGroup } from '../sharingFixtures';

const expected = '返回解析后的记录及内容类型或 URI 字段。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    let items: Sharing.ResolvedSharePayload[];
    try {
      items = await Sharing.getResolvedSharedPayloadsAsync();
    } catch (error) {
      rethrowMissingAppGroup(error);
      throw error;
    }
    if (!Array.isArray(items)) throw new Error('解析结果未返回数组。');
    if (!items.length) throw new CaseConditionError('请先接收一个测试分享。');
    if (
      items.some(
        (item) =>
          !item.contentType || !(item.contentUri === null || typeof item.contentUri === 'string')
      )
    )
      throw new Error('解析后的分享记录缺少内容类型或 URI。');
    const summary = items
      .map(
        (item) =>
          `${item.contentType} · ${item.contentMimeType ?? '无 MIME'} · ${item.contentUri ? '有内容 URI' : '无 URI'}`
      )
      .join('\n');
    const missing = items.some(
      (item) => item.originalName === undefined || item.contentSize === undefined
    );
    if (missing)
      throw new CaseConditionError(`${summary}\n当前实现未返回 originalName 或 contentSize。`);
    return summary;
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
          <Text style={styles.text}>{'1. 从文件应用把测试图分享到已注册的宿主。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「读取解析后的分享」，对照类型、MIME 和内容 URI 信息。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 应返回解析后的图片记录。'}</Text>
          <Text style={styles.text}>
            {
              '• 若原生未提供 originalName 或 contentSize，结果会提示字段缺失，仍需分别核对原始数据。'
            }
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取解析后的分享数据">
        <ActionButton
          label="读取解析后的分享"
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
