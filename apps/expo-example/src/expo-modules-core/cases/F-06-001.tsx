import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { uuid } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'uuid.namespace 暴露 RFC 4122 标准 dns/url/oid/x500 四个常量，且配合 uuid.v5 生成合法且互异的 v5 标识。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const ns = uuid.namespace;
    const v5Pattern = /^[\da-f]{8}-[\da-f]{4}-5[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
    const fromDns = uuid.v5('www.example.com', ns.dns);
    const fromUrl = uuid.v5('https://example.com', ns.url);
    const fromOid = uuid.v5('1.2.3.4', ns.oid);
    const fromX500 = uuid.v5('CN=example', ns.x500);
    const results = [fromDns, fromUrl, fromOid, fromX500];
    const entries = [
      `1. dns=${ns.dns} -> v5=${fromDns}`,
      `2. url=${ns.url} -> v5=${fromUrl}`,
      `3. oid=${ns.oid} -> v5=${fromOid}`,
      `4. x500=${ns.x500} -> v5=${fromX500}`,
    ];
    setLog(entries);
    assertResult(
      ns.dns === '6ba7b810-9dad-11d1-80b4-00c04fd430c8' &&
        ns.url === '6ba7b811-9dad-11d1-80b4-00c04fd430c8' &&
        ns.oid === '6ba7b812-9dad-11d1-80b4-00c04fd430c8' &&
        ns.x500 === '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
      'uuid.namespace 常量与 RFC 4122 标准不一致'
    );
    assertResult(
      fromDns === '2ed6657d-e927-568b-95e1-2665a8aea6a2',
      `DNS v5 向量不匹配：${fromDns}`
    );
    assertResult(
      results.every((value) => v5Pattern.test(value)) && new Set(results).size === 4,
      '生成的 UUID v5 格式非法或发生重复'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            使用内置 RFC 4122 命名空间（键名为小写 dns / url / oid / x500），无需权限。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 uuid.namespace」。</Text>
          <Text style={styles.text}>2. 核对四个标准常量及对应 uuid.v5() 输出。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="uuid.namespace 标准命名空间">
        <DataRow label="dns" value={uuid.namespace.dns} />
        <DataRow label="url" value={uuid.namespace.url} />
        <DataRow label="oid" value={uuid.namespace.oid} />
        <DataRow label="x500" value={uuid.namespace.x500} />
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
          label="核对 uuid.namespace"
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
