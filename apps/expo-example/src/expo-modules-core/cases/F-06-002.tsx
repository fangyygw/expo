import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Platform, requireOptionalNativeModule, uuid } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'globalThis.expo 的 cacheDir、documentsDir、expoModulesCoreVersion、modules、getViewConfig、uuidv4、uuidv5 均符合契约。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const expoGlobal = globalThis.expo;
    const os = String(Platform.OS);
    const moduleNames = expoGlobal?.modules ? Object.keys(expoGlobal.modules) : [];
    const blurConfig = expoGlobal?.getViewConfig('ExpoBlur', 'ExpoBlurView');
    const missingConfig = expoGlobal?.getViewConfig('ExpoMissingModuleAudit', 'MissingView');
    const id1 = expoGlobal?.uuidv4();
    const id2 = expoGlobal?.uuidv4();
    const id5 = expoGlobal?.uuidv5('www.example.com', uuid.namespace.dns);
    const version = expoGlobal?.expoModulesCoreVersion;
    const v4Pattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
    const hasRouter = Boolean((expoGlobal as { router?: unknown } | undefined)?.router);

    const entries = [
      `1. cacheDir=${String(expoGlobal?.cacheDir)}`,
      `2. documentsDir=${String(expoGlobal?.documentsDir)}`,
      `3. expoModulesCoreVersion=${version ? `${version.version} (${version.major}.${version.minor}.${version.patch})` : 'undefined'}`,
      `4. modules=${moduleNames.length} 个（含 ExpoApplication：${String(moduleNames.includes('ExpoApplication'))}）`,
      `5. getViewConfig(ExpoBlurView)=${blurConfig ? 'object' : 'null'}, missing=${String(missingConfig)}`,
      `6. uuidv4 互异=${String(id1 !== id2)}, uuidv5=${id5}`,
      `7. router（由 expo-router 挂载）=${String(hasRouter)}`,
    ];

    const probe = requireOptionalNativeModule<{
      echoBinarySync?: (input: Uint8Array) => Uint8Array;
      echoBinaryAsync?: (input: ArrayBuffer) => Promise<ArrayBuffer>;
    }>('ExpoExampleContracts');
    if (
      typeof probe?.echoBinarySync === 'function' &&
      typeof probe?.echoBinaryAsync === 'function'
    ) {
      const subOut = probe.echoBinarySync(Uint8Array.of(0x10, 0x20, 0x30, 0x40).subarray(1, 3));
      assertResult(
        subOut instanceof Uint8Array &&
          subOut.byteLength === 2 &&
          subOut[0] === 0x7a &&
          subOut[1] === 0x6a,
        `echoBinarySync(subarray) 异常: ${subOut instanceof Uint8Array ? `[${Array.from(subOut).join(',')}]` : typeof subOut}`
      );
      const emptyOut = probe.echoBinarySync(new Uint8Array(0));
      assertResult(
        emptyOut instanceof Uint8Array && emptyOut.byteLength === 0,
        `echoBinarySync(empty) 异常: byteLength=${emptyOut instanceof Uint8Array ? emptyOut.byteLength : typeof emptyOut}`
      );
      const bufOut = await probe.echoBinaryAsync(Uint8Array.of(1, 2, 3, 4).buffer);
      const bufBytes = bufOut instanceof ArrayBuffer ? Array.from(new Uint8Array(bufOut)) : null;
      assertResult(
        bufBytes !== null &&
          bufBytes.length === 4 &&
          bufBytes[0] === 4 &&
          bufBytes[1] === 3 &&
          bufBytes[2] === 2 &&
          bufBytes[3] === 1,
        `echoBinaryAsync(ArrayBuffer) 异常: ${bufBytes ? `[${bufBytes.join(',')}]` : typeof bufOut}`
      );
      entries.push('8. JSI↔NAPI 二进制直传: Uint8Array subarray + empty + ArrayBuffer PASS');
    } else {
      entries.push('8. JSI↔NAPI 二进制直传: 宿主未注册 ExpoExampleContracts 二进制探针，跳过');
    }

    setLog(entries);

    assertResult(Boolean(expoGlobal), 'globalThis.expo 未安装');
    if (os !== 'web') {
      assertResult(
        typeof expoGlobal.cacheDir === 'string' && expoGlobal.cacheDir.length > 0,
        'globalThis.expo.cacheDir 应为非空字符串'
      );
      assertResult(
        typeof expoGlobal.documentsDir === 'string' && expoGlobal.documentsDir.length > 0,
        'globalThis.expo.documentsDir 应为非空字符串'
      );
      assertResult(
        version !== undefined &&
          typeof version.version === 'string' &&
          version.version.length > 0 &&
          typeof version.major === 'number' &&
          typeof version.minor === 'number' &&
          typeof version.patch === 'number',
        `globalThis.expo.expoModulesCoreVersion 异常：${JSON.stringify(version)}`
      );
      if (os === 'harmony') {
        assertResult(
          version!.version.startsWith('57.0.26-oh.') &&
            version!.major === 57 &&
            version!.minor === 0 &&
            version!.patch === 26,
          `HarmonyOS expoModulesCoreVersion 不匹配：${JSON.stringify(version)}`
        );
      }
    }
    assertResult(
      typeof expoGlobal.modules === 'object' &&
        expoGlobal.modules !== null &&
        moduleNames.includes('ExpoApplication'),
      'globalThis.expo.modules 未包含 ExpoApplication'
    );
    assertResult(
      blurConfig !== null &&
        typeof blurConfig === 'object' &&
        typeof blurConfig.validAttributes === 'object' &&
        missingConfig === null,
      'globalThis.expo.getViewConfig 返回值异常'
    );
    assertResult(
      typeof id1 === 'string' &&
        typeof id2 === 'string' &&
        id1 !== id2 &&
        v4Pattern.test(id1) &&
        v4Pattern.test(id2),
      'globalThis.expo.uuidv4 返回值异常'
    );
    assertResult(
      id5 === '2ed6657d-e927-568b-95e1-2665a8aea6a2',
      `globalThis.expo.uuidv5 返回值异常：${String(id5)}`
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>宿主已安装 ExpoModulesCore 运行时及 ExpoBlurView 视图配置。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对 globalThis.expo」。</Text>
          <Text style={styles.text}>
            2. 查看目录路径、核心版本、模块表、视图配置查询以及 UUID 方法返回值。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="globalThis.expo 运行时属性与方法">
        <DataRow
          label="expoModulesCoreVersion"
          value={globalThis.expo?.expoModulesCoreVersion?.version ?? 'undefined'}
        />
        <DataRow
          label="已注册模块数"
          value={String(Object.keys(globalThis.expo?.modules ?? {}).length)}
        />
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
          label="核对 globalThis.expo"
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
