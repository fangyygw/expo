import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { htmlSample, textSample, urlSample } from '../clipboardCases';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '写入返回成功，回读与选中的测试样本一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function write(format: Clipboard.StringFormat) {
    const sample = format === Clipboard.StringFormat.HTML ? htmlSample : textSample;
    if (!(await Clipboard.setStringAsync(sample, { inputFormat: format })))
      throw new Error('写入失败。');
    const value = await Clipboard.getStringAsync({ preferredFormat: format });
    if (value === '' && (await Clipboard.hasStringAsync())) {
      throw new CaseConditionError(
        `剪贴板写入成功（hasStringAsync=true），但当前运行包未获系统剪贴板读取授权返回空串（${Platform.OS}：HarmonyOS API 12+ 读取剪贴板需申请 system_basic 级别的 ohos.permission.READ_PASTEBOARD 或使用安全粘贴控件；iOS 16+ 需在系统粘贴弹窗允许）。`
      );
    }
    if (value !== sample) throw new Error('回读与样本不符。');
    return '已写入并读回：' + format;
  }
  async function verify() {
    return write(Clipboard.StringFormat.PLAIN_TEXT);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'请使用测试剪贴板内容。写入操作会替换当前剪贴板。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点「写入纯文本测试内容」，核对 Result 显示纯文本回读成功。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点「写入 HTML 测试内容」，用相同格式读取并对照结果。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 两次都成功写入剪贴板，分别回读纯文本及 HTML。'}</Text>
          <Text style={styles.text}>{'• 后一次写入会替换前一次的剪贴板内容。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="复制纯文本或 HTML">
        <ActionButton
          label="写入纯文本测试内容"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="写入 HTML 测试内容"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => write(Clipboard.StringFormat.HTML))}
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
