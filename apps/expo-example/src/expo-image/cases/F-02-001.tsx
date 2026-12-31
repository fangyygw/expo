import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps,
  type ImageSource,
} from 'expo-image';
import { useState } from 'react';
import { Image as RNImage, Platform, StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type PlaceholderKey = 'blurhash' | 'thumbhash' | 'localAsset' | 'arraySource';
type MainSourceKey = 'nullSource' | 'uncachedRemote' | 'localAppIcon';

const SAMPLE_BLURHASH = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj';
const SAMPLE_THUMBHASH = '1QcSHQRnh493V4dIh4eXh1h4kJUI';

function resolveLocalAssetAsSource(assetId: number): ImageSource {
  const resolved = RNImage.resolveAssetSource(assetId);
  return {
    height: resolved.height,
    uri: resolved.uri,
    width: resolved.width,
  };
}

function getPlaceholderMeta(key: PlaceholderKey): {
  label: string;
  placeholder: ImageProps['placeholder'];
  summary: string;
} {
  if (key === 'blurhash') {
    return {
      label: 'BlurHash 对象',
      placeholder: { blurhash: SAMPLE_BLURHASH },
      summary: `{ blurhash: '${SAMPLE_BLURHASH}' }`,
    };
  }
  if (key === 'thumbhash') {
    return {
      label: 'ThumbHash 对象',
      placeholder: { thumbhash: SAMPLE_THUMBHASH },
      summary: `{ thumbhash: '${SAMPLE_THUMBHASH}' }`,
    };
  }
  if (key === 'localAsset') {
    return {
      label: '本地资源 sample.png',
      placeholder: samplePng,
      summary: `samplePng (moduleId=${samplePng})`,
    };
  }
  const arrayPlaceholder: ImageSource[] = [
    { blurhash: SAMPLE_BLURHASH, height: 32, width: 32 },
    resolveLocalAssetAsSource(samplePng),
  ];
  return {
    label: '数组源 [blurhash, sample]',
    placeholder: arrayPlaceholder,
    summary: '[{ blurhash, width: 32, height: 32 }, resolveAssetSource(samplePng)]',
  };
}

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '占位 / 替换已完成' };
  if (phase === 'error') return { tone: 'danger', text: '主图加载失败（保持占位）' };
  if (phase === 'running') return { tone: 'signal', text: '占位展示中，主图加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F02001() {
  const [placeholderKey, setPlaceholderKey] = useState<PlaceholderKey>('blurhash');
  const [mainSourceKey, setMainSourceKey] = useState<MainSourceKey>('nullSource');
  const [nonce, setNonce] = useState(1);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
    url?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'success',
    output: JSON.stringify(
      {
        placeholderType: 'blurhash',
        mainSource: null,
        note: '当前 source={null}，持续展示 BlurHash 占位图。',
      },
      null,
      2
    ),
  });

  const placeholderMeta = getPlaceholderMeta(placeholderKey);
  const remoteUrl = `https://picsum.photos/id/1018/600/400?nocache=${nonce}`;

  const mainSource: ImageProps['source'] = mainSourceKey === 'nullSource'
    ? null
    : mainSourceKey === 'localAppIcon'
      ? appIconPng
      : { uri: remoteUrl };

  const triggerUpdate = (nextPlaceholder: PlaceholderKey, nextMain: MainSourceKey) => {
    const nextNonce = nonce + 1;
    setPlaceholderKey(nextPlaceholder);
    setMainSourceKey(nextMain);
    setNonce(nextNonce);
    setLoadInfo({});

    if (nextMain === 'nullSource') {
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            action: 'showPlaceholderOnly',
            placeholderType: nextPlaceholder,
            mainSource: null,
          },
          null,
          2
        ),
      });
      return;
    }

    setResult({
      phase: 'running',
      output: `展示 ${getPlaceholderMeta(nextPlaceholder).label} 占位图，同时加载主图 (${nextMain})...`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
      url: event.source.url,
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          placeholderType: placeholderKey,
          mainSourceKey,
          note: '主图加载完成，已替换占位图。',
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    if (Platform.OS === 'android' && mainSourceKey === 'nullSource') {
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            event: 'onError (expected for source={null} on Android)',
            placeholderType: placeholderKey,
            mainSource: null,
            note: 'Android Glide 对 source={null} 回调空模型提示，占位图保持正常显示。',
          },
          null,
          2
        ),
      });
      return;
    }
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          placeholderType: placeholderKey,
          mainSourceKey,
          error: event.error,
          note: '主图失败时占位图应保持可见。',
        },
        null,
        2
      ),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            内置 BlurHash、ThumbHash 与本地 sample.png；测试「未缓存远程图」替换效果时需联网。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 在「source={'{null}'}（仅占位）」模式下依次点击「BlurHash 对象」「ThumbHash 对象」「本地 sample.png」「数组源 [blurhash, sample]」，验证四种占位图均可正常显示。</Text>
          <Text style={styles.specText}>2. 点击「未缓存远程图」（cachePolicy=none），观察加载期间先呈现所选占位图，完成后平滑过渡替换为远程主图。</Text>
          <Text style={styles.specText}>3. 点击「重新触发当前组合」可反复观察占位展示与主图替换全过程。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 四类 placeholder 在 source={'{null}'} 时均清晰可见，无报错。</Text>
          <Text style={styles.specText}>• 加载未缓存远程图时先展示占位图，触发 onLoad 后自动替换为完整主图。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${placeholderKey}-${mainSourceKey}-${nonce}`}
            cachePolicy="none"
            contentFit="cover"
            onError={handleError}
            onLoad={handleLoad}
            placeholder={placeholderMeta.placeholder}
            placeholderContentFit="cover"
            source={mainSource}
            style={styles.previewImage}
            transition={400}
          />
        </View>

        <Text style={styles.sectionLabel}>1. 选择 placeholder 类型</Text>
        <ActionRow>
          <ActionButton
            label="BlurHash 对象"
            onPress={() => triggerUpdate('blurhash', mainSourceKey)}
            tone={placeholderKey === 'blurhash' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="ThumbHash 对象"
            onPress={() => triggerUpdate('thumbhash', mainSourceKey)}
            tone={placeholderKey === 'thumbhash' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="本地 sample.png"
            onPress={() => triggerUpdate('localAsset', mainSourceKey)}
            tone={placeholderKey === 'localAsset' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="数组源 [blurhash, sample]"
            onPress={() => triggerUpdate('arraySource', mainSourceKey)}
            tone={placeholderKey === 'arraySource' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>2. 选择主图 source（观察占位与替换）</Text>
        <ActionRow>
          <ActionButton
            label="source={null}（仅占位）"
            onPress={() => triggerUpdate(placeholderKey, 'nullSource')}
            tone={mainSourceKey === 'nullSource' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="未缓存远程图"
            onPress={() => triggerUpdate(placeholderKey, 'uncachedRemote')}
            tone={mainSourceKey === 'uncachedRemote' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="本地主图 app-icon.png"
            onPress={() => triggerUpdate(placeholderKey, 'localAppIcon')}
            tone={mainSourceKey === 'localAppIcon' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="重新触发当前组合"
            onPress={() => triggerUpdate(placeholderKey, mainSourceKey)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="placeholder 类型" value={placeholderMeta.label} />
        <DataRow label="placeholder 参数" value={placeholderMeta.summary} />
        <DataRow
          label="主图 source"
          value={
            mainSourceKey === 'nullSource'
              ? 'null'
              : mainSourceKey === 'localAppIcon'
                ? 'app-icon.png'
                : remoteUrl
          }
        />
        <DataRow
          label="主图尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <CaseResult state={result} expected="人工确认占位图可见，且正常替换为加载完成的主图。" manual />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
  previewBox: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
