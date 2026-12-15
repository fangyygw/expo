import { useRouter } from 'expo-router';
import { SplitView } from 'expo-router/unstable-split-view';
import { useRef } from 'react';
import { ActionButton, Panel } from '../../src/ui';
export default function Layout() {
  const router = useRouter();
  const ref = useRef<import('react').ComponentRef<typeof SplitView> | null>(null);
  const select = (item: string) => {
    router.setParams({ item });
    ref.current?.show('secondary');
  };
  return (
    <SplitView
      ref={ref}
      columnMetrics={{ preferredPrimaryColumnWidthOrFraction: 0.3 }}
      topColumnForCollapsing="primary">
      <SplitView.Column>
        <Panel eyebrow="主栏" title="选择内容">
          <ActionButton label="第一个项目" onPress={() => select('A')} />
          <ActionButton label="第二个项目" onPress={() => select('B')} />
        </Panel>
      </SplitView.Column>
    </SplitView>
  );
}
