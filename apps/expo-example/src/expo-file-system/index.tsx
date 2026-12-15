import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-file-system"
        entries={[['F-11-001', '分段下载与恢复', '进度、暂停、恢复、MD5 和取消清理。']]}
      />
      <CaseList moduleId="expo-file-system" />
    </>
  );
}
