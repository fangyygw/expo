import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-task-manager"
        entries={[
          [
            'F-11-001',
            '后台工作和定时获取',
            '注册本示例的任务，核对系统调度、事件时间和取消结果。',
          ],
        ]}
      />
      <CaseList moduleId="expo-task-manager" />
    </>
  );
}
