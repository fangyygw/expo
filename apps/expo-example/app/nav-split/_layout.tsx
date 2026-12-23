import { Slot, useRouter } from 'expo-router';
import { SplitView } from 'expo-router/unstable-split-view';
import { useContext, useRef } from 'react';
import { SplitRoot } from '../../src/expo-router/SplitRoot';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton, Note, Panel } from '../../src/ui';
export default function Layout() {
  const router = useRouter();
  const ref = useRef<import('react').ComponentRef<typeof SplitView> | null>(null);
  const splitRootReady = useContext(SplitRoot);
  if (Platform.OS === 'ios' && !splitRootReady) return null;
  const select = (item: string) => {
    router.setParams({ item });
    ref.current?.show('secondary');
  };
  const primary = (
    <Panel eyebrow="主栏" title="选择内容">
      <ActionButton label="第一个项目" onPress={() => select('A')} />
      <ActionButton label="第二个项目" onPress={() => select('B')} />
      {Platform.OS === 'ios' && (
        <ActionButton label="返回路由用例" onPress={() => router.back()} />
      )}
    </Panel>
  );

  // Expo Router implements SplitView as a plain Slot on Android. Keep the
  // navigation actions visible and describe that limitation to the tester.
  if (Platform.OS === 'android') {
    return (
      <>
        {primary}
        <Note>Android 使用单栏兼容布局，可核对参数传递，原生分栏效果不适用。</Note>
        <Slot />
      </>
    );
  }
  return (
    <SplitView
      ref={ref}
      columnMetrics={{ preferredPrimaryColumnWidthOrFraction: 0.3 }}
      topColumnForCollapsing="primary">
      <SplitView.Column>
        {Platform.OS === 'ios' ? <SafeAreaView>{primary}</SafeAreaView> : primary}
      </SplitView.Column>
    </SplitView>
  );
}
