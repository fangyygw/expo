import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-app-metrics"
        entries={[['F-11-001', '网络请求观察', '筛选测试主机，检查开始和结束事件。']]}
      />
      <CaseList moduleId="expo-app-metrics" />
    </>
  );
}
