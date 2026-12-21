import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const PLUGIN_ASSET_NAME = 'app-icon';
const ANDROID_DRAWABLE_NAME = 'splashscreen_logo';
const expected =
  '按平台校验预置资源加载与预览渲染（HarmonyOS rawfile/expo-assets、iOS Images.xcassets、Android res/drawable）。';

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
      const os = String(Platform.OS);
      if (os === 'ios') {
        const assetA = Asset.fromURI(PLUGIN_ASSET_NAME);
        const assetB = Asset.fromURI(PLUGIN_ASSET_NAME);
        assertResult(assetA === assetB, 'Asset.fromURI 未复用同一实例。');
        setPreviewUri(PLUGIN_ASSET_NAME);
        return [
          '平台: ios (Images.xcassets)',
          '资源名: ' + PLUGIN_ASSET_NAME,
          'Asset.fromURI 实例复用: true',
          '渲染 URI: ' + PLUGIN_ASSET_NAME + '（通过 onDisplay/onLoad 完成预览确认）',
        ].join('\n');
      }

      if (os === 'android') {
        let hyphenRejected = false;
        try {
          await new Asset({
            name: PLUGIN_ASSET_NAME,
            type: 'png',
            uri: PLUGIN_ASSET_NAME,
          }).downloadAsync();
        } catch {
          hyphenRejected = true;
        }
        assertResult(
          hyphenRejected,
          'Android 资源名不支持连字符，app-icon 预期应被拒绝。'
        );
        const resAsset = new Asset({
          name: ANDROID_DRAWABLE_NAME,
          type: 'png',
          uri: ANDROID_DRAWABLE_NAME,
        });
        await resAsset.downloadAsync();
        const [resUriAsset] = await Asset.loadAsync(
          'file:///android_res/drawable/' + ANDROID_DRAWABLE_NAME + '.png'
        );
        assertResult(
          resAsset.downloaded &&
            typeof resAsset.localUri === 'string' &&
            resAsset.localUri.length > 0 &&
            resUriAsset?.downloaded &&
            typeof resUriAsset.localUri === 'string' &&
            resUriAsset.localUri.length > 0,
          'Android res/drawable 预置资源加载失败。'
        );
        setPreviewUri(resAsset.localUri);
        return [
          '平台: android (res/drawable)',
          'app-icon 含连字符拒绝校验: true',
          '裸资源名 localUri: ' + resAsset.localUri,
          'android_res URI localUri: ' + resUriAsset.localUri,
        ].join('\n');
      }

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
        '平台: harmony (rawfile/expo-assets)',
        '资源名: ' + PLUGIN_ASSET_NAME,
        'localUri: ' + asset.localUri,
        'downloaded: ' + String(asset.downloaded),
        'loadAsync 复用同一缓存 URI: true',
      ].join('\n');
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'app.json 已配置 ["expo-asset", { "assets": ["./assets/app-icon.png"] }]；HarmonyOS 使用 rawfile/expo-assets/manifest.json，iOS 使用 Images.xcassets/app-icon.imageset，Android 校验 res/drawable 资源（splashscreen_logo）。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「读取预置资源」。'}</Text>
          <Text style={styles.text}>{'2. 核对当前平台的预置资源解析与缓存结果。'}</Text>
          <Text style={styles.text}>{'3. 检查下方图标预览是否清晰可见。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• ' + expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="Config Plugin 预置资源">
        <ActionButton label="读取预置资源" disabled={running} onPress={verify} />
        {previewUri ? (
          <View style={styles.preview}>
            <Image
              key={revision}
              accessibilityLabel="plugin-app-icon"
              contentFit="contain"
              source={{ uri: previewUri }}
              style={styles.image}
              onLoad={() => setLoaded(true)}
              onDisplay={() => setLoaded(true)}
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
