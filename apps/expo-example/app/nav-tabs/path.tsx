import { usePathname } from 'expo-router';
import { Panel, Note } from '../../src/ui';
export default function Path() {
  return (
    <Panel eyebrow="当前路由" title={usePathname()}>
      <Note>预期路径为 /nav-tabs/path。点击计数标签并检查计数。</Note>
    </Panel>
  );
}
