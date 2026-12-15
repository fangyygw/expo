import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-calendar"
        entries={[['F-11-001', '日程与提醒', '新建专用日历，写入重复日程、修改提醒并检查回读。']]}
      />
      <CaseList moduleId="expo-calendar" />
    </>
  );
}
