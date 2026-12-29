import {
  getDocumentAsync,
  type DocumentPickerOptions,
  type DocumentPickerResult,
} from 'expo-document-picker';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { verifyDocumentPickerResult } from '../verifyResult';

const presets: { label: string; options: DocumentPickerOptions }[] = [
  { label: '文本通配 (text/*)', options: { type: 'text/*' } },
  { label: '文本或 JSON', options: { type: ['text/plain', 'application/json'] } },
  { label: '音视频 (audio/video)', options: { type: ['audio/*', 'video/*'], copyToCacheDirectory: false } },
];

const expected =
  '按 MIME 筛选选择文件时返回合法元数据（或取消时返回 canceled=true）；空 type 数组在 Android / HarmonyOS 上按预期拒绝，在 iOS / Web 上安全返回或取消不崩溃。';

function clearCopies(disposals: (() => void)[]) {
  for (const dispose of disposals.splice(0)) {
    try {
      dispose();
    } catch (error) {
      console.warn('清理文档选择缓存副本失败', error);
    }
  }
}

export default function DocumentPickerFilterEdgeCase() {
  const { state, run } = useCaseResult();
  const [selection, setSelection] = useState<{ label: string; result: DocumentPickerResult }>();
  const [edgeLog, setEdgeLog] = useState<string>('');
  const disposals = useRef<(() => void)[]>([]);
  const active = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    active.current = true;
    const copies = disposals.current;
    return () => {
      active.current = false;
      clearCopies(copies);
    };
  }, []);

  function pick({ label, options }: (typeof presets)[number]) {
    if (busy.current) return;
    busy.current = true;
    setSelection(undefined);
    setEdgeLog('');
    clearCopies(disposals.current);

    void run(async () => {
      const copies: (() => void)[] = [];
      try {
        const result = await getDocumentAsync(options);
        const message = verifyDocumentPickerResult(result, options, (dispose) =>
          copies.push(dispose)
        );
        if (active.current) {
          disposals.current.push(...copies.splice(0));
          setSelection({ label, result });
        }
        return `${label} · ${message}`;
      } finally {
        clearCopies(copies);
        busy.current = false;
      }
    });
  }

  function verifyEmptyType() {
    if (busy.current) return;
    busy.current = true;
    setSelection(undefined);
    setEdgeLog('');

    void run(async () => {
      try {
        const result = await getDocumentAsync({ type: [] });
        if (Platform.OS !== 'ios' && Platform.OS !== 'web') {
          throw new Error(`空 type 数组在 ${Platform.OS} 上预期应拒绝，但返回了 ${JSON.stringify(result)}`);
        }
        const msg = `Platform=${Platform.OS}：空 type 数组未崩溃，返回 canceled=${String(result.canceled)}`;
        if (active.current) setEdgeLog(msg);
        return msg;
      } catch (error) {
        if (
          error instanceof Error &&
          error.message.includes('预期应拒绝')
        ) {
          throw error;
        }
        const code =
          typeof (error as { code?: unknown })?.code === 'string'
            ? `[${(error as { code: string }).code}] `
            : '';
        const text = error instanceof Error ? error.message : String(error);
        const msg = `空 type 数组预期拒绝：${code}${text}`;
        if (active.current) setEdgeLog(msg);
        return msg;
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'iOS / Android / HarmonyOS 三端通用；按 MIME 筛选按钮需设备文件管理中存在对应类型文件（也可直接取消验证）；空数组边界按钮无需准备文件。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「空数组 type: [] 边界校验」，无需弹出选择器即可验证非法空数组参数处理。'}
          </Text>
          <Text style={styles.text}>
            {'2. 依次点击「文本通配 (text/*)」、「文本或 JSON」、「音视频 (audio/video)」，确认系统选择器按类型过滤，选取文件或取消并返回核对元数据。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="MIME 筛选与空参数边界">
        <ActionRow>
          <ActionButton
            label="空数组 type: [] 边界校验"
            disabled={state.phase === 'running'}
            onPress={verifyEmptyType}
          />
          {presets.map((preset) => (
            <ActionButton
              key={preset.label}
              label={preset.label}
              tone="secondary"
              disabled={state.phase === 'running'}
              onPress={() => pick(preset)}
            />
          ))}
        </ActionRow>
        {edgeLog ? <Text style={styles.log}>{edgeLog}</Text> : null}
        {selection && (
          <>
            <DataRow label="当前操作" value={selection.label} />
            <DataRow label="canceled" value={String(selection.result.canceled)} />
            {selection.result.canceled ? (
              <DataRow label="assets" value="null" />
            ) : (
              selection.result.assets.map((asset, index) => (
                <View key={`${asset.uri}-${index}`} style={styles.file}>
                  <DataRow label="文件名" value={asset.name} />
                  <DataRow label="MIME 类型" value={asset.mimeType || '未提供'} />
                  <DataRow
                    label="文件大小"
                    value={asset.size === undefined ? '未提供' : `${asset.size} B`}
                  />
                  <DataRow label="URI" value={asset.uri} />
                </View>
              ))
            )}
          </>
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  log: {
    marginTop: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    color: '#1F2937',
    fontSize: 12,
    lineHeight: 18,
  },
  file: {
    gap: 6,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#D1D5DB',
  },
});
