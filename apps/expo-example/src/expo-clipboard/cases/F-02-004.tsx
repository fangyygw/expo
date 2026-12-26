import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '按钮可用时给出 onPress 类型并回显待测属性。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify(): Promise<string> {
    if (!Clipboard.isPasteButtonAvailable)
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持 UIPasteControl 系统粘贴按钮（仅 iOS 16+ 支持）。`);
    throw new CaseConditionError('按钮已配置。请点击下方真实粘贴控件验证回调。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS 16+，准备测试剪贴板内容。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在 iOS 16+ 先复制测试文本或图片，再点击「检查粘贴按钮可用性」。'}
          </Text>
          <Text style={styles.text}>
            {'2. 如果系统粘贴按钮可见，点击真正的粘贴按钮并检查 Result。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 受支持的设备回显 text 或 image 回调类型。'}</Text>
          <Text style={styles.text}>
            {'• Android / HarmonyOS 或不支持 UIPasteControl 的设备只显示平台条件说明。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="系统粘贴按钮">
        <ActionButton
          label="检查粘贴按钮可用性"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {Clipboard.isPasteButtonAvailable && (
          <Clipboard.ClipboardPasteButton
            acceptedContentTypes={['plain-text', 'image']}
            backgroundColor="#1461a6"
            foregroundColor="#ffffff"
            cornerStyle="capsule"
            displayMode="iconAndLabel"
            imageOptions={{ format: 'png' }}
            style={{ width: 168, height: 44 }}
            onPress={(payload) =>
              void run(() => {
                if (payload.type !== 'text' && payload.type !== 'image')
                  throw new Error('未知粘贴类型。');
                return '收到系统粘贴回调：' + payload.type;
              })
            }
          />
        )}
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
