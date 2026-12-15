import { ManualList } from '../validation/ManualList';
import { CaseList } from '../validation/CaseUI';
export default function ModuleCases() {
  return (
    <>
      <ManualList
        module="expo-location"
        entries={[
          ['F-11-001', '后台定位与地理围栏', '单独申请授权，检查采样、进出围栏和停止后的状态。'],
        ]}
      />
      <CaseList moduleId="expo-location" />
    </>
  );
}
