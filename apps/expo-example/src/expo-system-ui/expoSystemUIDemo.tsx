/**
 * expo-system-ui 效果演示屏(catalog 卡「Expo System UI 效果演示」)——
 * docs/package/expo-system-ui-功能测试用例.md §5 的第三块载体。
 *
 * 通道设计:
 *   - LabScreen 根涂不透明 palette.canvas,窗口底色在常规屏不可见——
 *     视觉判定走「根窗口观察窗」路由 /root-view(contentStyle transparent 全屏直通);
 *   - 色板/自定义 hex/重置(null)即时改根窗口背景,当前读值+色块实时回显(影子状态);
 *   - 诚实边界:初始三级优先(persisted>configured>system 回落)与构建期键说明在屏。
 *
 * hilog:[ExpoSystemUILog] DEMO(每次 set/get 终态打点)。
 */
import { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text as RNText, View } from 'react-native';

import * as SystemUI from 'expo-system-ui';

import { ActionButton, ActionRow, Field, Note, Panel, Tag, palette } from '../ui';

const DEMO_LOG_TAG = '[ExpoSystemUILog] DEMO';

/** 快设色板(覆盖明/暗/高饱和/低饱和;末位=canvas 基准)。 */
const SWATCHES: ReadonlyArray<{ label: string; color: string }> = [
  { label: '玫红', color: '#B03060' },
  { label: '钴蓝', color: '#1F6FEB' },
  { label: '松绿', color: '#2E7D32' },
  { label: '琥珀', color: '#F5A623' },
  { label: '绛紫', color: '#5A2D82' },
  { label: '墨青', color: '#0A0F14' },
  { label: '雾白', color: '#FAFAFA' },
  { label: '纯白', color: '#FFFFFF' },
  { label: '纯黑', color: '#000000' },
  { label: '半透明蓝', color: '#803366CC' },
  { label: '实验室灰', color: palette.canvas },
];

function log(action: string, detail: string): void {
  console.info(`${DEMO_LOG_TAG} ${action}|${detail}`);
}

/** 声明面 ColorValue|null,运行时恒 string(六位小写 hex)|null——收窄到屏内状态类型。 */
function toHexOrNull(value: Awaited<ReturnType<typeof SystemUI.getBackgroundColorAsync>>): string | null {
  return typeof value === 'string' ? value : null;
}

export function ExpoSystemUIDemoScreen() {
  const [currentColor, setCurrentColor] = useState<string | null>(null);
  const [hexInput, setHexInput] = useState('#1F6FEB');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const value = await SystemUI.getBackgroundColorAsync();
      setCurrentColor(toHexOrNull(value));
      log('get', String(value));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const apply = useCallback(async (color: string | null, label: string) => {
    try {
      await SystemUI.setBackgroundColorAsync(color);
      const value = await SystemUI.getBackgroundColorAsync();
      setCurrentColor(toHexOrNull(value));
      setError(null);
      log('set', `${label}|${String(color)}|read=${String(value)}`);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      log('set-failed', `${label}|${message}`);
    }
  }, []);

  return (
    <>
      <Panel eyebrow="影子状态读" title="当前根窗口背景">
        <View style={styles.currentRow}>
          <View style={[styles.currentSwatch, { backgroundColor: currentColor ?? 'transparent' }]} />
          <RNText style={styles.currentHex}>{currentColor ?? 'null(未初始化)'}</RNText>
          <Tag tone="signal">{currentColor === null ? 'null' : '#rrggbb'}</Tag>
        </View>
        <ActionRow>
          <ActionButton label="重读 get" tone="secondary" onPress={() => void refresh()} />
          <ActionButton
            label="重置 set(null)"
            tone="secondary"
            onPress={() => void apply(null, 'reset')}
          />
        </ActionRow>
        {error !== null ? <Note>{`最近一次操作失败:${error}(错误码面见接口适配篇 §1.4)`}</Note> : null}
        <Note>
          读为伴生影子状态(鸿蒙无系统读 API,G1):「设置必经本模块」则读值恒准。null 重置=删持久键+三级优先回落(锁 light→#ffffff)。
        </Note>
      </Panel>

      <Panel eyebrow="写通道" title="快设色板">
        <View style={styles.swatchGrid}>
          {SWATCHES.map(swatch => (
            <ActionButton
              key={swatch.color}
              label={`${swatch.label} ${swatch.color}`}
              disabled={currentColor === swatch.color.toLowerCase()}
              onPress={() => void apply(swatch.color, swatch.label)}
            />
          ))}
        </View>
        <Note>半透明蓝(#803366CC)演示 alpha 丢弃:写侧窗口色含 alpha,读回恒 #3366cc 六位小写无 alpha。</Note>
      </Panel>

      <Panel eyebrow="写通道" title="自定义 hex">
        <Field label="任意 CSS3(SVG) 色(如 #1F6FEB / darkslateblue / rgb(46,125,50))" onChangeText={setHexInput} value={hexInput} />
        <ActionRow>
          <ActionButton label="设为根背景" onPress={() => void apply(hexInput, 'custom')} />
        </ActionRow>
        <Note>非法色 reject ERR_INVALID_ARGUMENT_TYPE——RN 0.84 `processColor` 对非法色返 undefined(非 null),框架 nullable 类型门拒收(SUI-04/API-10 因果链);显式传 null 才是重置。</Note>
      </Panel>

      <Panel eyebrow="视觉验证" title="根窗口观察窗">
        <ActionRow>
          <ActionButton label="打开观察窗 /root-view" onPress={() => router.push('/root-view')} />
        </ActionRow>
        <Note>
          常规屏(LabScreen)涂不透明画布,窗口底色不可见——观察窗页 contentStyle
          透明全屏直通:整屏即根窗口背景色,在观察窗内换色可看整屏实时变化(SUI-07 目检通道)。
        </Note>
      </Panel>

      <Panel eyebrow="机制与诚实边界" title="初始三级优先与构建期键">
        <View style={styles.factRow}>
          <RNText style={styles.fact}>1. 初始背景三级优先:persisted(preferences 真读回,反超上游 Android 死写入) &gt; configured(module.json5 metadata) &gt; 系统回落(锁 light→#ffffff)。</RNText>
          <RNText style={styles.fact}>2. demo 事实:app/_layout.tsx 模块作用域每次冷启动重设 {palette.canvas}(上游 d.ts 认可的根文件用法)——跨启动持久化被其覆盖,观察窗看的是「根文件链」效果。</RNText>
          <RNText style={styles.fact}>3. 构建期键:metadata 已注入 expo.harmony.userInterfaceStyle=light;未注入 rootViewBackgroundColor(app.json 无顶层 backgroundColor)——冷启动初始=系统回落档。</RNText>
          <RNText style={styles.fact}>4. userInterfaceStyle 无运行时 API:改 app.json 重打包才可切 dark/automatic(SUI-10 人工例)。</RNText>
        </View>
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  currentRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  currentSwatch: {
    borderColor: palette.lineStrong,
    borderRadius: 8,
    borderWidth: 1,
    height: 44,
    width: 44,
  },
  currentHex: {
    flex: 1,
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '700',
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  factRow: {
    gap: 6,
  },
  fact: {
    color: palette.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
