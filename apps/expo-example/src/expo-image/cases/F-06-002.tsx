import { CaseResult, type CaseResultState } from '@/src/registry';
import {
  Image,
  type ImageErrorEventData,
  type ImageLoadEventData,
} from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  formatError,
  Panel,
  Tag,
} from '@/src/ui';

type AssetKey = 'sample' | 'appIcon';

const ASSET_MAP: Record<AssetKey, { label: string; source: number }> = {
  sample: { label: 'sample.png (160×96)', source: samplePng },
  appIcon: { label: 'app-icon.png (1024×1024)', source: appIconPng },
};

function getStatusMeta(phase: AsyncResultState['phase'], locked: boolean): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'error') return { tone: 'danger', text: '操作异常' };
  if (phase === 'running') return { tone: 'signal', text: '执行中' };
  if (locked) return { tone: 'signal', text: '资源已锁定' };
  if (phase === 'success') return { tone: 'success', text: '未锁定 / 正常' };
  return { tone: 'neutral', text: '待操作' };
}

export default function F06002() {
  const imageRef = useRef<Image>(null);
  const [selected, setSelected] = useState<AssetKey>('sample');
  const [locked, setLocked] = useState(false);
  const [loadCount, setLoadCount] = useState(0);
  const [lastLoadedDim, setLastLoadedDim] = useState<string>('-');
  const [lastAction, setLastAction] = useState<string>('初始化加载 sample.png');
  const [result, setResult] = useState<CaseResultState>({ phase: 'idle' });

  const current = ASSET_MAP[selected];

  const handleSwitchSource = (key: AssetKey) => {
    setSelected(key);
    const label = ASSET_MAP[key].label;
    const actionText = locked
      ? `锁定状态下切换 source -> ${label}（预期被锁定阻止加载）`
      : `切换 source -> ${label}`;
    setLastAction(actionText);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'switchSource',
          targetSource: label,
          isLocked: locked,
          expectedEffect: locked
            ? '预览保持原图，onLoad 不触发'
            : '预览切换为新图，触发 onLoad',
        },
        null,
        2
      ),
    });
  };

  const handleLock = async () => {
    if (!imageRef.current) {
      setResult({ phase: 'error', conditionUnmet: true, output: 'imageRef.current 为空' });
      return;
    }
    setResult({ phase: 'running', output: '正在调用 lockResourceAsync()...' });
    try {
      await imageRef.current.lockResourceAsync();
      setLocked(true);
      setLastAction('已调用 lockResourceAsync()');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'lockResourceAsync()',
            locked: true,
            currentPropSource: current.label,
            hint: '现在切换图片源应被阻止，直到调用 reloadAsync() 或 unlockResourceAsync()',
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleReload = async () => {
    if (!imageRef.current) {
      setResult({ phase: 'error', conditionUnmet: true, output: 'imageRef.current 为空' });
      return;
    }
    setResult({ phase: 'running', output: '正在调用 reloadAsync() 强制重载...' });
    try {
      await imageRef.current.reloadAsync();
      setLastAction('已调用 reloadAsync()（无视锁强制重载）');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'reloadAsync()',
            locked,
            currentPropSource: current.label,
            note: 'reloadAsync() 应忽略锁定状态并重新加载当前 source',
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleUnlock = async () => {
    if (!imageRef.current) {
      setResult({ phase: 'error', conditionUnmet: true, output: 'imageRef.current 为空' });
      return;
    }
    setResult({ phase: 'running', output: '正在调用 unlockResourceAsync()...' });
    try {
      await imageRef.current.unlockResourceAsync();
      setLocked(false);
      setLastAction('已调用 unlockResourceAsync()');
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            method: 'unlockResourceAsync()',
            locked: false,
            currentPropSource: current.label,
            note: '已解锁，后续切换图片源将恢复正常加载',
          },
          null,
          2
        ),
      });
    } catch (error) {
      setResult({ phase: 'error', output: formatError(error) });
    }
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const dim = `${event.source.width} × ${event.source.height}`;
    setLoadCount(n => n + 1);
    setLastLoadedDim(dim);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          propSource: current.label,
          locked,
          loadedWidth: event.source.width,
          loadedHeight: event.source.height,
          cacheType: event.cacheType,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    setResult({
      phase: 'error',
      output: JSON.stringify({ event: 'onError', error: event.error }, null, 2),
    });
  };

  const status = getStatusMeta(result.phase, locked);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            已内置本地静态图 sample.png (160×96) 与 app-icon.png (1024×1024)；本用例不改变组件 key，以保持同一原生实例状态。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 先点击「lockResourceAsync()」锁定当前显示的 sample.png。</Text>
          <Text style={styles.specText}>2. 点击「切至 app-icon.png」，观察画面与 onLoad 次数是否被锁定阻止。</Text>
          <Text style={styles.specText}>3. 点击「reloadAsync()」，验证无视锁定强制重载为 app-icon.png。</Text>
          <Text style={styles.specText}>4. 点击「unlockResourceAsync()」解锁后再次自由切换两张图片验证恢复正常。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• 锁定后切换 source 不刷新预览，onLoad 计数保持不变。</Text>
          <Text style={styles.specText}>• reloadAsync() 可无视锁强制加载最新 source；解锁后切图立即生效。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            ref={imageRef}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={current.source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="切至 sample.png"
            onPress={() => handleSwitchSource('sample')}
            tone={selected === 'sample' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="切至 app-icon.png"
            onPress={() => handleSwitchSource('appIcon')}
            tone={selected === 'appIcon' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="lockResourceAsync()"
            onPress={() => {
              void handleLock();
            }}
            tone={locked ? 'danger' : 'secondary'}
          />
          <ActionButton
            label="reloadAsync()"
            onPress={() => {
              void handleReload();
            }}
            tone="primary"
          />
          <ActionButton
            label="unlockResourceAsync()"
            onPress={() => {
              void handleUnlock();
            }}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="锁状态" value={locked ? '已锁定 (locked)' : '未锁定 (unlocked)'} />
        <DataRow label="当前传入 source" value={current.label} />
        <DataRow label="最近 onLoad 尺寸" value={lastLoadedDim} />
        <DataRow label="onLoad 触发次数" value={String(loadCount)} />
        <DataRow label="最近操作" value={lastAction} />
        <CaseResult state={result} expected="核对 onLoad 计数，并人工确认锁定、强制重载和解锁后的画面。" manual />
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
  previewBox: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
