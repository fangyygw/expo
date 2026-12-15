import { useRouter } from 'expo-router';
import { ActionButton, Note, Panel } from '../../ui';
export default function NestedNavigators() {
  const router = useRouter();
  return (
    <>
      <Panel eyebrow="交互测试" title="顶部标签">
        <Note>
          进入首页后增加计数，点第二个标签，检查路径随选择变化。重新选择首页检查计数是否保留，随后使用系统返回。
        </Note>
        <ActionButton label="打开双标签页" onPress={() => router.push('/nav-tabs')} />
      </Panel>
      <Panel eyebrow="交互测试" title="主栏和详情">
        <Note>
          点主栏中的选项，观察详情内容。窄屏上检查主栏与详情切换。横屏或平板上检查并排展示。逐级返回后应回到当前用例。
        </Note>
        <ActionButton label="打开分栏页" onPress={() => router.push('/nav-split')} />
      </Panel>
    </>
  );
}
