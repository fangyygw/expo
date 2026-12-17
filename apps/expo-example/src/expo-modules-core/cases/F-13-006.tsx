import { StyleSheet, Text, View } from 'react-native';
import { reloadAppAsync } from 'expo-modules-core';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { assertResult } from '../../validation/publicTypes';
const runtimeId = randomUUID();
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '重载后检测到运行标记已变化，清除本页临时文件。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const marker = new File(Paths.cache, 'expo-example-reload-audit.txt');
    if (!marker.exists)
      throw new CaseConditionError('请先点击「重载应用」，应用恢复后再回到本页。');
    const previous = marker.textSync();
    assertResult(previous !== runtimeId, '运行标记还没有更新');
    marker.delete();
    return '已检测到新的 JS 运行实例，临时文件已清除。';
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 Demo 样本。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「重载应用」，等待重新进入 Demo 首页。'}</Text>
          <Text style={styles.text}>{'2. 重新进入此页，点击「核对重载结果」。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对应用重载'}>
        <ActionButton
          label="重载应用"
          disabled={state.phase === 'running'}
          tone="secondary"
          onPress={() =>
            void run(async () => {
              const marker = new File(Paths.cache, 'expo-example-reload-audit.txt');
              if (!marker.exists) marker.create();
              marker.write(runtimeId);
              await reloadAppAsync('Expo example runtime audit');
              throw new CaseConditionError('等待重载；应用恢复后回到本页核对。');
            })
          }
        />
        <ActionButton
          label={'核对重载结果'}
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
