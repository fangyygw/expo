import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected =
  'UpdateManifest 接受版本 57（含省略 assets 与空扩展名）并拒绝 58；ManifestFactory 正确解析 ExpoUpdatesManifest / EmbeddedManifest 并拒绝旧版 releaseId 清单。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-manifests']![0]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'该包仅提供原生宿主服务接口（无公开 JS API）。HarmonyOS 通过内置 ExpoExampleContracts 原生探针验证契约；未集成该原生探针的平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证内置清单」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Result。用例依次用运行时版本 57 和 58 校验同一份清单。'}
          </Text>
          <Text style={styles.text}>
            {'3. 核对入口名以 .js 结尾，ExpoUpdatesManifest / EmbeddedManifest 属性读取正确且旧清单被拒绝。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
          <Text style={styles.text}>{'• 入口文件以 .js 结尾，assets 为空。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'解析更新清单'}>
        <ActionButton
          label={'验证内置清单'}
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
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
