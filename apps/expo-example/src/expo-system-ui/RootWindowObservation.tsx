import { useRouter } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, palette } from '../ui';

const colors = ['#B03060', '#1F6FEB', '#2E7D32', '#F5A623', '#0A0F14', '#FAFAFA'];

export function RootWindowObservation({ standalone = false }: { standalone?: boolean }) {
  const router = useRouter();
  const { state, run } = useCaseResult();
  const [readBack, setReadBack] = useState<string | null>(null);
  const originalColor = useRef<Awaited<ReturnType<typeof SystemUI.getBackgroundColorAsync>>>(null);
  const pending = useRef<Promise<unknown> | null>(null);
  const shouldRestore = useRef(false);

  useEffect(() => {
    return () => {
      async function restore() {
        await pending.current;
        if (shouldRestore.current) {
          await SystemUI.setBackgroundColorAsync(originalColor.current);
        }
      }

      void restore().catch((error) => console.warn('恢复根窗口底色失败', error));
    };
  }, []);

  async function apply(color: string | null) {
    if (pending.current) return;
    const operation = run(async () => {
      setReadBack(null);
      if (!shouldRestore.current) {
        originalColor.current = await SystemUI.getBackgroundColorAsync();
        shouldRestore.current = true;
      }
      await SystemUI.setBackgroundColorAsync(color);
      const actual = await SystemUI.getBackgroundColorAsync();
      const hex = typeof actual === 'string' ? actual.toLowerCase() : null;
      if (color !== null && hex !== color.toLowerCase()) {
        throw new Error(`设置 ${color}，读回 ${String(actual)}，颜色不一致。`);
      }
      if (color === null && actual !== null && !/^#[0-9a-f]{6}$/i.test(hex ?? '')) {
        throw new Error(`重置后读回了无效的颜色 ${String(actual)}。`);
      }
      setReadBack(hex);
      return `设置 ${color ?? 'null'}，接口读回 ${hex ?? 'null'}。`;
    });
    pending.current = operation;
    try {
      await operation;
    } finally {
      pending.current = null;
    }
  }

  const busy = state.phase === 'running';
  return (
    <>
      <SafeAreaView
        edges={standalone ? ['top', 'bottom'] : ['bottom']}
        style={standalone ? [styles.root, StyleSheet.absoluteFill] : styles.root}>
        {standalone && (
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="返回"
              hitSlop={8}
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/module/expo-system-ui');
              }}>
              <Text style={styles.back}>‹</Text>
            </Pressable>
            <Text style={styles.title}>根窗口观察窗</Text>
          </View>
        )}
        <View style={styles.observation}>
          <Text style={styles.hint}>窗口观察区 · 与下方读回色块对照</Text>
        </View>
        <Panel eyebrow="交互测试" title="设置根窗口底色">
          <View style={styles.swatches}>
            {colors.map((color) => (
              <Pressable
                key={color}
                accessibilityRole="button"
                accessibilityLabel={`设置根窗口底色 ${color}`}
                disabled={busy}
                onPress={() => void apply(color)}
                style={styles.swatchButton}>
                <View style={[styles.swatch, { backgroundColor: color }]} />
                <Text style={styles.label}>{color}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.readBack}>
            {readBack !== null && <View style={[styles.preview, { backgroundColor: readBack }]} />}
            <Text style={styles.readBackLabel}>
              {readBack === null ? '接口读回预览' : `接口读回预览 ${readBack}`}
            </Text>
          </View>
          <ActionButton label="重置根窗口底色" disabled={busy} onPress={() => void apply(null)} />
        </Panel>
        <Panel eyebrow="Result" title="执行结果">
          <CaseResult
            state={state}
            expected="代码核对颜色读回值。人工对照窗口观察区和读回色块是否同时变色。"
            manual
            ready={state.phase === 'success'}
          />
        </Panel>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: 12, padding: 16 },
  header: {
    alignItems: 'center',
    backgroundColor: palette.surface,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
  },
  back: { color: palette.signal, fontSize: 34 },
  title: { color: palette.text, fontSize: 18, fontWeight: '700' },
  observation: { alignItems: 'center', flex: 1, justifyContent: 'center', minHeight: 44 },
  hint: {
    backgroundColor: 'rgba(17,24,39,0.72)',
    borderRadius: 10,
    color: '#FFFFFF',
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 8,
    textAlign: 'center',
  },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatchButton: { alignItems: 'center', gap: 4 },
  swatch: {
    borderColor: palette.lineStrong,
    borderRadius: 8,
    borderWidth: 1,
    height: 34,
    width: 34,
  },
  label: { color: palette.muted, fontSize: 10 },
  readBack: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  preview: {
    borderColor: palette.lineStrong,
    borderRadius: 6,
    borderWidth: 1,
    height: 24,
    width: 24,
  },
  readBackLabel: { color: palette.text, fontSize: 13 },
});
