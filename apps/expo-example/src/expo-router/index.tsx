import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-router"
        entries={[
          ['F-11-001', '顶部标签与分栏导航', '测试切换标签、返回栈、宽窄屏布局及分栏交互。'],
        ]}
      />
      <CaseList moduleId="expo-router" />
    </>
  );
}
