import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { reloadAppAsync } from 'expo-modules-core';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const runtimeId = randomUUID();
const expected = '重载后检测到运行标记已变化，清除本页临时文件。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const marker = new File(Paths.cache, 'expo-example-reload-audit.txt');
    if (!marker.exists) {
      const entry = '1. 未找到临时标记文件 expo-example-reload-audit.txt';
      setLog([entry]);
      throw new CaseConditionError('请先点击「重载应用」，应用恢复后再回到本页。');
    }
    const previous = marker.textSync();
    const entries = [
      `1. 上次运行标记：${previous}`,
      `2. 当前运行标记：${runtimeId}`,
    ];
    setLog(entries);
    assertResult(previous !== runtimeId, '运行标记还没有更新');
    marker.delete();
    const finalEntries = [...entries, '3. 运行实例已更换，临时文件已清除'];
    setLog(finalEntries);
    return finalEntries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>宿主应用允许 JS 重载并可读写缓存目录。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「重载应用」，等待重新进入 Demo 首页。</Text>
          <Text style={styles.text}>2. 重新进入此页，点击「核对重载结果」并查看步骤日志。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="核对应用重载">
        <DataRow label="当前运行标记" value={runtimeId} />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="重载应用"
          disabled={state.phase === 'running'}
          tone="secondary"
          onPress={() =>
            void run(async () => {
              const marker = new File(Paths.cache, 'expo-example-reload-audit.txt');
              if (!marker.exists) marker.create();
              marker.write(runtimeId);
              setLog([`1. 已写入运行标记：${runtimeId}`, '2. 正在调用 reloadAppAsync()...']);
              await reloadAppAsync('Expo example runtime audit');
              throw new CaseConditionError('等待重载；应用恢复后回到本页核对。');
            })
          }
        />
        <ActionButton
          label="核对重载结果"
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
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
