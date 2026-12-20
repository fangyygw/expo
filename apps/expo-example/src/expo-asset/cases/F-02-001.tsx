import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import {
  checkInvalidMd5Format,
  checkInvalidUri,
  checkUnknownModule,
  fixtures,
  loadAssetBatch,
  type AssetFixture,
} from '../probe';

const expected =
  '未注册模块 ID、不支持的 URI、非法 MD5 格式均被拦截报错，后续合法资源仍能正常加载与预览。';

export default function AssetInvalidModuleScenario() {
  const { state, run } = useCaseResult();
  const [preview, setPreview] = useState<{ uri: string; label: string }>();
  const [loaded, setLoaded] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [logs, setLogs] = useState<string[]>([]);
  const [revision, setRevision] = useState(0);

  function verify(fixture: AssetFixture) {
    setRevision((value) => value + 1);
    setPreview(undefined);
    setLoaded(false);
    setPreviewError(undefined);
    setLogs([]);
    void run(async () => {
      const steps: string[] = [];

      const unknownError = checkUnknownModule();
      steps.push('1. 未注册模块 ID 已拦截: ' + unknownError);

      const uriError = await checkInvalidUri();
      steps.push('2. 不支持 URI 已拦截: ' + uriError);

      if (String(Platform.OS) === 'harmony') {
        const md5Error = await checkInvalidMd5Format();
        steps.push('3. 非法 MD5 格式已拦截: ' + md5Error);
      } else {
        steps.push('3. 非法 MD5 格式严格校验: 仅 HarmonyOS 原生强制校验 32 位十六进制');
      }

      const [result] = await loadAssetBatch([fixture]);
      assertResult(result, '合法资源未返回可预览结果。');
      steps.push('4. 恢复加载合法资源成功: ' + fixture.label + ' -> ' + result.uri);

      setLogs(steps);
      setPreview({ uri: result.uri, label: fixture.label });
      return steps.join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已打包 sample.png 和 app-icon.png。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「检查并加载 sample.png」，依次触发无效模块 ID、无效 URI 与非法 MD5 格式错误。'}
          </Text>
          <Text style={styles.text}>{'2. 核对错误拦截日志，以及恢复后的图片预览。'}</Text>
          <Text style={styles.text}>{'3. 换「检查并加载 app-icon.png」复测恢复过程。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="异常参数拦截与恢复">
        <ActionRow>
          {fixtures.map((fixture) => (
            <ActionButton
              key={fixture.name}
              label={'检查并加载 ' + fixture.label}
              disabled={state.phase === 'running'}
              onPress={() => verify(fixture)}
            />
          ))}
        </ActionRow>
        {logs.length > 0 ? (
          <View style={styles.logBox}>
            {logs.map((line) => (
              <Text key={line} selectable style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        {preview ? (
          <Image
            key={revision}
            accessibilityLabel={preview.label}
            contentFit="contain"
            source={{ uri: preview.uri }}
            style={styles.preview}
            onLoad={() => setLoaded(true)}
            onError={({ error }) => setPreviewError(error || '恢复后的图片加载失败。')}
          />
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            previewError
              ? { phase: 'error', output: previewError }
              : state.phase === 'success' && !loaded
                ? { phase: 'running', output: '等待恢复后的图片加载。' }
                : state
          }
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderRadius: 10,
    gap: 4,
    padding: 10,
  },
  logLine: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
  preview: { height: 180, borderRadius: 12, backgroundColor: palette.canvas },
});
