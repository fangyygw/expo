import { useState } from 'react';
import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import { Platform, requireNativeViewManager } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const MissingNativeView =
  String(Platform.OS) === 'harmony'
    ? requireNativeViewManager<ViewProps>('ExpoMissingModuleAudit', 'MissingView')
    : null;

const expected =
  '未注册视图查询 getViewConfig 返回 null，requireNativeViewManager 不抛异常并返回有效组件对象（Android/iOS 返回对应 displayName 且惰性注册视图配置；HarmonyOS 降级渲染普通 View 回传有效布局）。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const os = String(Platform.OS);
    const missingCfg = globalThis.expo?.getViewConfig('ExpoMissingModuleAudit', 'MissingView') ?? null;
    assertResult(missingCfg === null, 'getViewConfig 对未注册视图应返回 null');

    const probeName = `MissingView_${Date.now()}`;
    const originalWarn = console.warn;
    const warnings: string[] = [];
    console.warn = (...args: unknown[]) => {
      warnings.push(args.map(String).join(' '));
    };
    let Comp: ReturnType<typeof requireNativeViewManager<ViewProps>>;
    try {
      Comp = requireNativeViewManager<ViewProps>('ExpoMissingModuleAudit', probeName);
    } finally {
      console.warn = originalWarn;
    }

    const displayName = (Comp as { displayName?: string } | null)?.displayName;
    const validComp = Comp != null && (typeof Comp === 'function' || typeof Comp === 'object');
    assertResult(validComp, 'requireNativeViewManager 未返回有效的组件引用');

    if (os === 'harmony') {
      if (!layout) {
        throw new CaseConditionError('请等待降级 View 回传 onLayout 布局尺寸。');
      }
      const expectedName = `ExpoHarmony(ExpoMissingModuleAudit_${probeName})`;
      const entries = [
        '1. getViewConfig("ExpoMissingModuleAudit", "MissingView") === null',
        `2. requireNativeViewManager 返回组件 displayName=${String(displayName)}`,
        `3. 降级 <View> onLayout 尺寸：${layout.width} × ${layout.height} dp`,
      ];
      setLog(entries);
      assertResult(displayName === expectedName, `HarmonyOS 组件 displayName 异常：${String(displayName)}`);
      assertResult(layout.width > 0 && layout.height > 0, '降级视图未产生有效布局');
      return entries.join('\n');
    }

    const entries = [
      `1. 当前平台：${os}`,
      '2. getViewConfig("ExpoMissingModuleAudit", "MissingView") === null',
      `3. requireNativeViewManager 返回组件 displayName=${String(displayName)}`,
      `4. 同步捕获告警数=${warnings.length}（RN 0.86 惰性注册 viewConfigProvider，仅首次渲染时触发）`,
    ];
    setLog(entries);
    assertResult(displayName === probeName, `原生组件 displayName 异常：${String(displayName)}`);
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            Android / iOS / HarmonyOS 均通用：校验未注册视图的 getViewConfig 与 requireNativeViewManager 降级行为。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「核对未注册视图降级」。</Text>
          <Text style={styles.text}>
            2. 核对 getViewConfig 返回 null 且 requireNativeViewManager 不抛异常（HarmonyOS 同时核对降级占位 View 布局，Android/iOS 核对 displayName）。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="未注册视图渲染降级">
        {MissingNativeView ? (
          <MissingNativeView
            style={styles.fallbackBox}
            onLayout={({ nativeEvent }) => setLayout(nativeEvent.layout)}
          >
            <Text style={styles.text}>降级占位内容</Text>
          </MissingNativeView>
        ) : null}
        <DataRow
          label={String(Platform.OS) === 'harmony' ? '降级视图布局' : '当前平台'}
          value={
            String(Platform.OS) === 'harmony'
              ? layout
                ? `${layout.width} × ${layout.height} dp`
                : '等待 onLayout'
              : String(Platform.OS)
          }
        />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="核对未注册视图降级"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
  fallbackBox: {
    alignItems: 'center',
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    height: 48,
    justifyContent: 'center',
    width: '100%',
  },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
