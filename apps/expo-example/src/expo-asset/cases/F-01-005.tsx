import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const PLUGIN_ASSET_NAME = 'app-icon';
const expected =
  '通过裸资源名 app-icon 成功加载 Config Plugin 预置资源并渲染预览；若未在当前平台 prebuild 预置则标记条件不满足。';

export default function ConfigPluginAssetScenario() {
  const { state, run } = useCaseResult();
  const [previewUri, setPreviewUri] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [revision, setRevision] = useState(0);
  const running = state.phase === 'running';

  function verify() {
    setRevision((value) => value + 1);
    setPreviewUri(undefined);
    setLoaded(false);
    setPreviewError(undefined);
    void run(async () => {
      try {
        const asset = Asset.fromURI(PLUGIN_ASSET_NAME);
        await asset.downloadAsync();
        const [loadedAsset] = await Asset.loadAsync(PLUGIN_ASSET_NAME);
        assertResult(
          asset.downloaded &&
            typeof asset.localUri === 'string' &&
            asset.localUri.length > 0 &&
            loadedAsset?.localUri === asset.localUri,
          '预置资源加载结果或缓存 URI 不一致。'
        );
        setPreviewUri(asset.localUri);
        return [
          '资源名: ' + PLUGIN_ASSET_NAME,
          'localUri: ' + asset.localUri,
          'downloaded: ' + String(asset.downloaded),
          'loadAsync 复用同一缓存 URI: true',
        ].join('\n');
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (String(Platform.OS) !== 'harmony') {
          throw new CaseConditionError(
            '当前平台 (' + Platform.OS + ') 未通过本仓库 prebuild 预置 app-icon：' + message
          );
        }
        throw error instanceof Error ? error : new Error(message);
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'app.json 已配置 ["expo-asset", { "assets": ["./assets/app-icon.png"] }] 并执行 HarmonyOS prebuild，生成 rawfile/expo-assets/manifest.json。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取预置资源 app-icon」。'}</Text>
          <Text style={styles.text}>{'2. 核对 Asset.fromURI 与 Asset.loadAsync 均返回同一 localUri。'}</Text>
          <Text style={styles.text}>{'3. 检查下方图标预览是否清晰可见。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Config Plugin 预置资源">
        <ActionButton label="读取预置资源 app-icon" disabled={running} onPress={verify} />
        {previewUri ? (
          <View style={styles.preview}>
            <Image
              key={revision}
              accessibilityLabel="plugin-app-icon"
              contentFit="contain"
              source={{ uri: previewUri }}
              style={styles.image}
              onLoad={() => setLoaded(true)}
              onError={({ error }) => setPreviewError(error || '预置图标预览失败。')}
            />
          </View>
        ) : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={
            previewError
              ? { phase: 'error', output: previewError }
              : state.phase === 'success' && !loaded
                ? { phase: 'running', output: '等待预置图标预览加载。' }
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
  preview: { height: 180, padding: 12, borderRadius: 12, backgroundColor: palette.canvas },
  image: { flex: 1 },
});
