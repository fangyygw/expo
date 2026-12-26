/**
 * expo-system-ui 效果演示屏(catalog 卡「Expo System UI 效果演示」)——
 * docs/package/expo-system-ui-功能测试用例.md §5 的第三块载体。
 *
 * 通道设计:
 *   - LabScreen 根涂不透明 palette.canvas,窗口底色在常规屏不可见——
 *     通过「根窗口观察窗」对照窗口底色与读回预览;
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
          读取结果反映当前窗口背景色（部分平台如 HarmonyOS 无系统级窗口底色读取接口，由模块维护最近一次写入状态）；传 null 将重置为系统默认背景色。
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
          在观察窗切换颜色，对照上方窗口观察区与接口读回预览（部分平台的状态栏底色由系统或导航栏单独控制）。
        </Note>
      </Panel>

      <Panel eyebrow="机制与诚实边界" title="初始三级优先与构建期键">
        <View style={styles.factRow}>
          <RNText style={styles.fact}>1. 初始背景优先级：应用持久化/运行时写入 &gt; 构建期配置（app.json backgroundColor） &gt; 系统明暗模式默认底色。</RNText>
          <RNText style={styles.fact}>2. 示例应用说明：app/_layout.tsx 在模块初始化时设置了画布基准色 {palette.canvas}，可在观察窗中实时对比切换效果。</RNText>
          <RNText style={styles.fact}>3. 构建期配置：app.json 中的 userInterfaceStyle / backgroundColor 需重新预构建打包后生效。</RNText>
          <RNText style={styles.fact}>4. userInterfaceStyle 无运行时修改 API，如需切换深浅色模式请修改 app.json 后重新构建。</RNText>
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
