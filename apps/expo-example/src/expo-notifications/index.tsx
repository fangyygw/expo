import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-notifications"
        entries={[['F-11-001', '本地通知预约与取消', '按本页标识预约、检查、取消并观察实际投递。']]}
      />
      <CaseList moduleId="expo-notifications" />
    </>
  );
}
