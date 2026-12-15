import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';

export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-audio"
        entries={[['F-11-001', '系统播放控制', '使用内置音轨验证锁屏信息与系统播放控制。']]}
      />
      <CaseList moduleId="expo-audio" />
    </>
  );
}
