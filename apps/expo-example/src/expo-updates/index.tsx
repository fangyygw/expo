import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <CaseList moduleId="expo-updates" />
      <ManualList
        module="expo-updates"
        sectionIndex={2}
        entries={[['F-11-001', '检查更新与回滚', '检查签名更新、日志、待切换版本和回滚状态。']]}
      />
    </>
  );
}
