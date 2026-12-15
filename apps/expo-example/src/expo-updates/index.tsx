import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-updates"
        entries={[['F-11-001', '检查更新与回滚', '检查签名更新、日志、待切换版本和回滚状态。']]}
      />
      <CaseList moduleId="expo-updates" />
    </>
  );
}
