/**
 * 根窗口观察窗 —— expo-system-ui 视觉验证页(路由 /root-view)。
 *
 * 页面本体 contentStyle/根 View 全透明:整屏直通根窗口背景(Window
 * setWindowBackgroundColor 写入面)——在常规 LabScreen(不透明画布)上不可见的
 * 窗口底色,在此页即整个屏幕(SUI-07 目检通道 / 效果演示屏入口)。
 *
 * 浮层:半透明毛玻璃卡片承载快设色板+读值——换色时整屏实时变化即视觉闭环。
 */
import { useCallback, useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StyleSheet, Text as RNText, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import * as SystemUI from 'expo-system-ui';

import { palette } from '../src/ui';

/** 声明面 ColorValue|null,运行时恒 string(六位小写 hex)|null——收窄到屏内状态类型。 */
function toHexOrNull(value: Awaited<ReturnType<typeof SystemUI.getBackgroundColorAsync>>): string | null {
  return typeof value === 'string' ? value : null;
}

const QUICK_SWATCHES: ReadonlyArray<string> = [
  '#B03060',
  '#1F6FEB',
  '#2E7D32',
  '#F5A623',
  '#0A0F14',
  '#FAFAFA',
];

export default function RootViewScreen() {
  const [currentColor, setCurrentColor] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setCurrentColor(toHexOrNull(await SystemUI.getBackgroundColorAsync()));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const apply = useCallback(async (color: string | null) => {
    await SystemUI.setBackgroundColorAsync(color);
    setCurrentColor(toHexOrNull(await SystemUI.getBackgroundColorAsync()));
  }, []);

  return (
    <>
      <Stack.Screen
        options={{
          contentStyle: { backgroundColor: 'transparent' },
          title: '根窗口观察窗',
        }}
      />
      <SafeAreaView edges={['bottom']} style={styles.root}>
        {/* 本体透明:整屏即根窗口背景色 */}
        <View style={styles.hintWrap}>
          <RNText style={styles.hint}>
            整屏即根窗口背景色{'\n'}
            当前:{currentColor ?? 'null'}{'\n'}
            下方换色观察整屏实时变化;标题栏返回
          </RNText>
        </View>
        <View style={styles.panel}>
          <RNText style={styles.panelTitle}>快设(写根窗口)</RNText>
          <View style={styles.swatchRow}>
            {QUICK_SWATCHES.map(color => (
              <View key={color} style={styles.swatchCell}>
                <RNText
                  style={[styles.swatch, { backgroundColor: color }]}
                  onPress={() => void apply(color)}
                >
                  {' '}
                </RNText>
                <RNText style={styles.swatchLabel}>{color.slice(1)}</RNText>
              </View>
            ))}
          </View>
          <RNText style={styles.reset} onPress={() => void apply(null)}>
            重置 set(null)——回落浅色白底(demo 锁 light)
          </RNText>
        </View>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  hintWrap: {
    // RN 0.86 类型面摘除了 StyleSheet.absoluteFillObject——按其原值展开
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    backgroundColor: 'rgba(17,24,39,0.55)',
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 24,
    overflow: 'hidden',
    paddingHorizontal: 18,
    paddingVertical: 14,
    textAlign: 'center',
  },
  panel: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 18,
    margin: 16,
    padding: 14,
  },
  panelTitle: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatchCell: {
    alignItems: 'center',
    gap: 3,
  },
  swatch: {
    borderColor: 'rgba(17,24,39,0.25)',
    borderRadius: 10,
    borderWidth: 1,
    color: 'transparent',
    fontSize: 28,
    height: 44,
    lineHeight: 44,
    overflow: 'hidden',
    textAlign: 'center',
    width: 44,
  },
  swatchLabel: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 9,
  },
  reset: {
    color: palette.signal,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
  },
});
