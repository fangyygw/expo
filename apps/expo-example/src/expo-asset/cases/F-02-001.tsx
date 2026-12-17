import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

import { checkUnknownModule, fixtures, loadAssetBatch, type AssetFixture } from '../probe';

const expected = '未注册的 ID 抛出资源查找错误，后续有效资源依然能加载和预览。';

export default function AssetInvalidModuleScenario() {
  const { state, run } = useCaseResult();
  const [preview, setPreview] = useState<{ uri: string; label: string }>();
  const [loaded, setLoaded] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [revision, setRevision] = useState(0);

  function verify(fixture: AssetFixture) {
    setRevision((value) => value + 1);
    setPreview(undefined);
    setLoaded(false);
    setPreviewError(undefined);
    void run(async () => {
      const error = checkUnknownModule();
      const [result] = await loadAssetBatch([fixture]);
      assertResult(result, '合法资源未返回可预览结果。');
      setPreview({ uri: result.uri, label: fixture.label });
      return '异常信息：' + error + '\n恢复资源：' + fixture.label;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'应用已打包两张内置 PNG。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「检查并加载 sample.png」。页面先传入未注册的模块 ID，再尝试加载合法图片。'}
          </Text>
          <Text style={styles.text}>{'2. 在 Result 核对错误内容和恢复资源名称。'}</Text>
          <Text style={styles.text}>{'3. 换「检查并加载 app-icon.png」复测恢复过程。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 未注册模块 ID 产生资源查找错误。'}</Text>
          <Text style={styles.text}>
            {'• 之后能加载选中的合法图片并显示预览；记录的恢复资源与按钮一致。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="未注册资源与恢复">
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
        {preview && (
          <Image
            key={revision}
            accessibilityLabel={preview.label}
            contentFit="contain"
            source={{ uri: preview.uri }}
            style={styles.preview}
            onLoad={() => setLoaded(true)}
            onError={({ error }) => setPreviewError(error || '恢复后的图片加载失败。')}
          />
        )}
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
  preview: { height: 180, borderRadius: 12, backgroundColor: palette.canvas },
});
