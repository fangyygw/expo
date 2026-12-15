import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-secure-store"
        entries={[['F-11-001', '生物认证保护', '系统授权、取消、回读和清理。']]}
      />
      <CaseList moduleId="expo-secure-store" />
    </>
  );
}
