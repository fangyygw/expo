import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, Text, View } from 'react-native';
import { DataRow, Note, palette } from '../../ui';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { DEFAULT_SPLASH_OPTIONS, assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  const logs: string[] = [];
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');
  logs.push('[1/4] 原生模块检查：ExpoSplashScreen 已就绪');

  try {
    SplashScreen.setOptions({ duration: 0, fade: false });
    logs.push('[2/4] setOptions({ duration: 0, fade: false }) -> OK');

    const prevented = await SplashScreen.preventAutoHideAsync();
    assertCondition(prevented === true, `preventAutoHideAsync() 预期返回 true，实际 ${String(prevented)}。`);
    logs.push(`[3/4] 就绪后 preventAutoHideAsync() -> ${String(prevented)} (PASS)`);

    const syncHide = SplashScreen.hide();
    const asyncHide = await SplashScreen.hideAsync();
    assertCondition(
      syncHide === undefined && asyncHide === undefined,
      `hide/hideAsync 返回异常：hide=${String(syncHide)}, hideAsync=${String(asyncHide)}`
    );
    logs.push('[4/4] 重复 hide() / hideAsync() -> undefined (PASS)');
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }

  logs.push('前置断言全部通过，请结合冷启动画面目视确认后在 Result 勾选结论。');
  return logs.join('\n');
}

export default function SplashColdStartConfigCase() {
  return (
    <SplashScreenCase
      spec={splashScreenCases['F-03-001']}
      execute={execute}
      manual
      extraContent={(
        <View style={styles.section}>
          <Note>
            根布局 app/_layout.tsx 在模块顶层调用 preventAutoHideAsync()，待内置字体加载完成后调用 hideAsync() 释放启动画面。Config Plugin 在鸿蒙预构建时会写入 module.json5 的 startWindowBackground 与 startWindowIcon 资源。
          </Note>
          <View>
            <DataRow
              label="背景色 (backgroundColor)"
              value={(
                <View style={styles.swatchRow}>
                  <View style={styles.swatch} />
                  <Text selectable style={styles.swatchText}>{palette.canvas}</Text>
                </View>
              )}
            />
            <DataRow label="启动图片 (image)" value="./assets/app-icon.png" />
            <DataRow label="缩放模式 (resizeMode)" value="contain" />
            <DataRow label="默认图片宽度 (imageWidth)" value="100 (插件默认值)" />
            <DataRow label="鸿蒙启动页资源" value="$color:expo_splash_background / $media:expo_splash_icon" />
            <DataRow label="默认过渡动画" value="duration=400ms, fade=true" />
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  swatchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  swatch: {
    backgroundColor: palette.canvas,
    borderColor: palette.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    height: 16,
    width: 16,
  },
  swatchText: {
    color: palette.text,
    fontSize: 13,
    fontWeight: '600',
  },
});
