import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, View } from 'react-native';
import { DataRow, Note, palette } from '../../ui';
import { SplashScreenCase } from '../SplashScreenCase';
import { splashScreenCases } from '../config';
import { DEFAULT_SPLASH_OPTIONS, assertCondition, getSplashNativeModule } from '../helpers';

export async function execute() {
  assertCondition(getSplashNativeModule() !== null, '未检测到 ExpoSplashScreen 原生模块。');

  try {
    SplashScreen.setOptions({ duration: 0, fade: false });
    const prevented = await SplashScreen.preventAutoHideAsync();
    assertCondition(prevented === true, `preventAutoHideAsync() 预期返回 true，实际 ${String(prevented)}。`);
    SplashScreen.hide();
    await SplashScreen.hideAsync();
    return `就绪后 preventAutoHideAsync -> ${String(prevented)}；重复 hide / hideAsync 均幂等完成，请结合冷启动画面目检。`;
  } finally {
    SplashScreen.setOptions(DEFAULT_SPLASH_OPTIONS);
  }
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
            根布局 app/_layout.tsx 在模块顶层调用 preventAutoHideAsync()，待内置字体加载完成后调用 hideAsync() 释放启动画面。
          </Note>
          <View>
            <DataRow label="背景色 (backgroundColor)" value={palette.canvas} />
            <DataRow label="启动图片 (image)" value="./assets/app-icon.svg" />
            <DataRow label="缩放模式 (resizeMode)" value="contain" />
            <DataRow label="默认图片宽度 (imageWidth)" value="100 (插件默认值)" />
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
});
